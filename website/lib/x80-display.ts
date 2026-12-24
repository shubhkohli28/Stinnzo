import type { MeshStandardMaterial } from 'three';

// The supplied X80 atlas stores the landscape screen clockwise in the left strip.
// Keep the screen self-lit, without applying its sharpening to metal or glass.
export function configureX80Display(material: MeshStandardMaterial) {
  const source = material.map?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (material.name !== 'aiStandardSurface2_1001' || source?.width !== 2048 || source.height !== 2048) return;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', `
      vec2 panel = (vec2(vMapUv.y, 1.0 - vMapUv.x) * 2048.0 - vec2(546.0,1298.0)) / vec2(1410.0,616.0);
      float insetX = max(0.0, panel.y - 0.76) * 0.18;
      if (panel.y >= 0.0 && panel.y <= 1.0 && panel.x >= insetX && panel.x <= 1.0 - insetX) {
        // Sample a slightly finer mip while keeping trilinear filtering in motion.
        vec3 lcd = texture2D(map, vMapUv, -0.65).rgb;
        gl_FragColor.rgb = mix(lcd, gl_FragColor.rgb, 0.06);
      }
      #include <colorspace_fragment>
    `);
  };
  return source;
}

export function drawX80Display(canvas: HTMLCanvasElement, source: CanvasImageSource) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(0, -1, 1, 0, 0, 616);
  ctx.drawImage(source, 134, 546, 616, 1410, 0, 0, 616, 1410);
}
