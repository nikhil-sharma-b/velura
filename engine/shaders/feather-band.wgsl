// The feather's preview (app redesign 09): the selection's coverage softened
// as the feather would soften it, then a band of ink wherever that leaves it
// part way. Drawn over the presented frame, as the marching ants are.
struct Soften {
  // Document pixels to a texel of the softened coverage, along each side.
  shrink: i32,
  // Texels the blur reaches either side.
  reach: i32,
  // The Gaussian's deviation, in texels.
  sigma: f32,
}

@group(0) @binding(0) var source: texture_2d<f32>;
@group(0) @binding(1) var<uniform> soften: Soften;

@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4<f32> {
  let x = f32(i32(index) / 2) * 4.0 - 1.0;
  let y = f32(i32(index) & 1) * 4.0 - 1.0;
  return vec4<f32>(x, y, 0.0, 1.0);
}

/** The mean coverage of the document pixels under a texel. */
@fragment
fn shrinkMain(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
  let size = vec2<i32>(textureDimensions(source));
  let first = vec2<i32>(position.xy) * soften.shrink;
  // The last row and column can hang over the canvas: only what is on it counts.
  let last = min(first + soften.shrink, size);
  var sum = 0.0;
  for (var y = first.y; y < last.y; y++) {
    for (var x = first.x; x < last.x; x++) {
      sum += textureLoad(source, vec2<i32>(x, y), 0).r;
    }
  }
  let count = (last.x - first.x) * (last.y - first.y);
  return vec4<f32>(sum / f32(count), 0.0, 0.0, 1.0);
}

fn blurAlong(texel: vec2<i32>, step: vec2<i32>) -> vec4<f32> {
  let size = vec2<i32>(textureDimensions(source));
  var sum = textureLoad(source, texel, 0).r;
  var weights = 1.0;
  for (var i = 1; i <= soften.reach; i++) {
    let weight = exp(-f32(i * i) / (2.0 * soften.sigma * soften.sigma));
    // The canvas edge is not an edge of the selection, so what is selected
    // up to it does not fade there.
    let ahead = clamp(texel + step * i, vec2<i32>(0), size - 1);
    let behind = clamp(texel - step * i, vec2<i32>(0), size - 1);
    sum += weight * (textureLoad(source, ahead, 0).r + textureLoad(source, behind, 0).r);
    weights += 2.0 * weight;
  }
  return vec4<f32>(sum / weights, 0.0, 0.0, 1.0);
}

@fragment
fn acrossMain(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
  return blurAlong(vec2<i32>(position.xy), vec2<i32>(1, 0));
}

@fragment
fn downMain(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
  return blurAlong(vec2<i32>(position.xy), vec2<i32>(0, 1));
}

// The present pass's uniform, read here only for the view.
struct Present {
  toOutput: mat3x3<f32>,
  background: vec4<f32>,
  strokeOpacity: f32,
  activeOpacity: f32,
  hasBelow: f32,
  hasAbove: f32,
  toDoc: mat3x3<f32>,
  docSize: vec2<f32>,
  strokeMode: f32,
  workspaceBackground: vec4<f32>,
}

@group(0) @binding(2) var<uniform> present: Present;
@group(0) @binding(3) var smooth_sampler: sampler;

// The paper's own ink, #1E1C19, whatever the theme: it lies on the painting.
const INK = vec3<f32>(30.0, 28.0, 25.0) / 255.0;
const OPACITY = 0.12;
// How many logits from half covered the band has faded out by. Half of that,
// where it is half as strong, is the feather's radius from the edge.
const FADED = 7.5;

@fragment
fn bandMain(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
  let point = (present.toDoc * vec3<f32>(position.xy, 1.0)).xy;
  let reached = vec2<f32>(textureDimensions(source)) * f32(soften.shrink);
  let covered = textureSampleLevel(source, smooth_sampler, point / reached, 0.0).r;
  if (any(point < vec2<f32>(0.0)) || any(point >= present.docSize)) {
    discard;
  }
  let held = clamp(covered, 0.0001, 0.9999);
  let strength = 1.0 - smoothstep(0.0, FADED, abs(log(held / (1.0 - held))));
  let alpha = OPACITY * strength;
  return vec4<f32>(INK * alpha, alpha);
}
