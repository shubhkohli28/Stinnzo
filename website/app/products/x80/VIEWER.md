# Product and cabin viewers

The Diamond, X80 and TS7 product pages share a Three.js viewer. Their geometry
is built in `../product-model.js`, using the existing concept renders as
perspective-correct display textures. The transparent canvas lets the page
background show through. The isolated renders in `public/collection` serve as
previews while the 3D scene loads and on devices without WebGL.

The cabin viewer in `app/studios` is a separate experience and uses its own model
and camera controls.
