// The present pass's uniform, read here only for the view: the ants are drawn
// through the same screen-to-document mapping the picture was, so they sit on
// the selection's edge at any zoom, rotation or flip.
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

@group(0) @binding(0) var<uniform> present: Present;
// One byte of coverage per document pixel (07).
@group(0) @binding(1) var selection: texture_2d<f32>;
// x: how far the dashes have marched, in CSS pixels; y: screen pixels to one of
// those, which the line is as wide as.
@group(0) @binding(2) var<uniform> ants: vec4<f32>;

@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4<f32> {
  let x = f32(i32(index) / 2) * 4.0 - 1.0;
  let y = f32(i32(index) & 1) * 4.0 - 1.0;
  return vec4<f32>(x, y, 0.0, 1.0);
}

/** Whether the document pixel under a screen point is at least half selected. */
fn selected(screen: vec2<f32>) -> bool {
  let point = (present.toDoc * vec3<f32>(screen, 1.0)).xy;
  if (any(point < vec2<f32>(0.0)) || any(point >= present.docSize)) {
    return false;
  }
  return textureLoad(selection, vec2<i32>(floor(point)), 0).r >= 0.5;
}

// The paper and ink of the light theme whatever the theme is, as the outline
// lies on the painting: #FBF9F4 and #1E1C19.
const PAPER = vec3<f32>(251.0, 249.0, 244.0) / 255.0;
const INK = vec3<f32>(30.0, 28.0, 25.0) / 255.0;
/** Each dash of ink, and the paper between two, in CSS pixels. */
const DASH = 4.0;

/** Which way out of the selection is, from a point on its edge. */
fn outward(screen: vec2<f32>, reach: f32) -> vec2<f32> {
  var out = vec2<f32>(0.0);
  for (var x = -1; x <= 1; x++) {
    for (var y = -1; y <= 1; y++) {
      let way = vec2<f32>(f32(x), f32(y));
      if (!selected(screen + way * reach)) {
        out += way;
      }
    }
  }
  return out;
}

@fragment
fn fragmentMain(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
  let screen = position.xy;
  let density = ants.y;
  // Edge detection in screen space: a selected pixel with an unselected
  // neighbour a line's width away is on the outline, so the line stays as wide
  // however far the canvas is zoomed.
  if (!selected(screen)) {
    discard;
  }
  let enclosed =
    selected(screen + vec2<f32>(density, 0.0)) &&
    selected(screen - vec2<f32>(density, 0.0)) &&
    selected(screen + vec2<f32>(0.0, density)) &&
    selected(screen - vec2<f32>(0.0, density));
  if (enclosed) {
    discard;
  }
  // Dashes along the edge, clockwise round it, counted off whichever axis it
  // runs closer to. Counted off both at once they would run together where
  // the edge crosses that diagonal.
  let out = outward(screen, 3.0 * density);
  let along = vec2<f32>(-out.y, out.x);
  var run = screen.x + screen.y;
  if (abs(along.x) > abs(along.y)) {
    run = screen.x * sign(along.x);
  } else if (along.y != 0.0) {
    run = screen.y * sign(along.y);
  }
  let dash = floor((run / density - ants.x) / DASH);
  let inked = dash - 2.0 * floor(dash / 2.0);
  return vec4<f32>(mix(PAPER, INK, inked), 1.0);
}
