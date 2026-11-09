# 01: Walking skeleton — WebGPU device and canvas host

**What to build:** Opening the app shows a live canvas that fills the window and resizes with it. On a browser without WebGPU, the artist instead sees a clear explanation of what is missing and which browsers work, rather than a blank or broken page.

This is the walking skeleton: it establishes the engine module boundary, the command-and-snapshot contract between React and the engine, and the test harness everything else is written against.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A WebGPU device initializes on load and presents a cleared canvas
- [ ] The canvas fills the viewport and handles resize and device-pixel-ratio changes without distortion
- [ ] Browsers without WebGPU show an explanatory wall naming the supported browsers, not an error
- [ ] Device initialization failure is distinguished from device absence, with different messaging
- [ ] The engine module contains no React, Next, or DOM-framework imports, enforced by a lint rule that fails CI
- [ ] The engine exposes commands in and a snapshot out; React subscribes to the snapshot and issues commands
- [ ] A test runner is configured and runs in CI
- [ ] A headless-browser harness can drive the engine facade and read back rendered pixels
