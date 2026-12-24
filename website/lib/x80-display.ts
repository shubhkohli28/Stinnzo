import { MeshPhysicalMaterial, MeshStandardMaterial } from 'three';

function hasDisplayAtlas(material: MeshStandardMaterial) {
  const source = material.map?.image as { width: number; height: number } | undefined;
  return material.name === 'aiStandardSurface2_1001' && source?.width === 2048 && source.height === 2048;
}

// The landscape display occupies a clockwise strip in the shared X80 atlas.
const panelMask = `
  vec2 panel = (vec2(vMapUv.y, 1.0 - vMapUv.x) * 2048.0 - vec2(546.0,1298.0)) / vec2(1410.0,616.0);
  float insetX = max(0.0, panel.y - 0.76) * 0.18;
  bool onPanel = panel.y >= 0.0 && panel.y <= 1.0 && panel.x >= insetX && panel.x <= 1.0 - insetX;
`;

export function configureX80Display(material: MeshStandardMaterial) {
  if (!hasDisplayAtlas(material)) return;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', `
      ${panelMask}
      if (onPanel) {
        vec3 lcd = texture2D(map, vMapUv, -0.65).rgb;
        gl_FragColor.rgb = mix(lcd, gl_FragColor.rgb, 0.06);
      }
      #include <colorspace_fragment>
    `);
  };
}

// The showroom has its own copy. Preserve the cached GLB and the single-product viewer.
export function showroomX80Material(source: MeshStandardMaterial) {
  if (!hasDisplayAtlas(source)) return source.clone();
  const glass = new MeshPhysicalMaterial();
  MeshStandardMaterial.prototype.copy.call(glass, source);
  glass.defines.PHYSICAL = '';
  glass.clearcoat = 1;
  glass.clearcoatRoughness = 0.04;
  glass.emissiveIntensity = 0.82 * 0.88 * 0.88;
  glass.onBeforeCompile = shader => {
    shader.uniforms.lcdIntensity = { value: glass.emissiveIntensity };
    shader.fragmentShader = 'uniform float lcdIntensity;\n' + shader.fragmentShader
      .replace('#include <lights_physical_fragment>', `
        ${panelMask}
        if (onPanel) roughnessFactor = 0.08;
        #include <lights_physical_fragment>
        if (!onPanel) material.clearcoat = 0.0;
      `)
      .replace('#include <colorspace_fragment>', `
        if (onPanel) {
          vec3 lcd = texture2D(map, vMapUv, -0.65).rgb * lcdIntensity;
          vec3 coat = min(clearcoatSpecularDirect + clearcoatSpecularIndirect, vec3(0.06));
          gl_FragColor.rgb = mix(lcd, gl_FragColor.rgb, 0.06) + coat;
        }
        #include <colorspace_fragment>
      `);
  };
  return glass;
}
