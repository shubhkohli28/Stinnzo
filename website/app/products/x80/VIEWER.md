# X80 viewer integration

`viewer.tsx` is the replaceable hero-panel boundary. Until approved models and working scenes are available it renders a static, non-interactive concept image. Do not expose controls for an unavailable scene.

The future viewer should treat these as two independent assets and experiences:

- **Product view:** standalone X80 device GLB, with drag-to-rotate, zoom and a reset control. The product model is not the car-interior model.
- **In-car view:** separate car-interior GLB, with its own driver, dashboard and screen camera presets and any hotspots supported by the prepared model.

Once both scenes are implemented and usable, add accessible, clearly labeled Product view and In-car view controls. Handle loading, failure and unsupported or slow devices with an appropriate static fallback. Support touch and keyboard controls, reduced motion, and responsive sizing. Inspect each GLB's hierarchy, scale, materials, size and licensing before integration; avoid promising individual-part interactions until the model supports them.
