import * as THREE from 'three';

export const AMPHITHEATER_CENTER_Z = 3.2;
export const AMPHITHEATER_FLOOR_Y = -2.1;

function createStudioEnvironmentScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0b0c0e');

  // Dark charcoal studio interior shell with warm-neutral overhead softbox lightformers
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(24, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#14161a', side: THREE.BackSide })
  );
  envScene.add(dome);

  // Overhead wide softbox lightformers for crisp specular edge highlights on dark products
  const mainSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(13.0, 6.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.55, 2.46), side: THREE.DoubleSide })
  );
  mainSoftbox.position.set(0, 9.0, 1.8);
  mainSoftbox.rotation.x = Math.PI / 2 + 0.22;
  envScene.add(mainSoftbox);

  const overheadRimSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(9.0, 3.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.15, 2.02), side: THREE.DoubleSide })
  );
  overheadRimSoftbox.position.set(0, 7.6, -4.8);
  overheadRimSoftbox.lookAt(0, 0, -1.5);
  envScene.add(overheadRimSoftbox);

  const leftSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 3.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.05, 2.08, 2.15), side: THREE.DoubleSide })
  );
  leftSoftbox.position.set(-7.8, 5.8, 4.5);
  leftSoftbox.lookAt(0, 0, 0);
  envScene.add(leftSoftbox);

  const rightSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 3.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.08, 2.05, 2.0), side: THREE.DoubleSide })
  );
  rightSoftbox.position.set(7.8, 5.8, 4.5);
  rightSoftbox.lookAt(0, 0, 0);
  envScene.add(rightSoftbox);

  const frontFillPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(11.0, 3.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.46, 1.5), side: THREE.DoubleSide })
  );
  frontFillPanel.position.set(0, 2.8, 11.2);
  frontFillPanel.lookAt(0, 0, 0);
  envScene.add(frontFillPanel);

  // Subtle lime bounce strips low on the outer rear perimeter (~50% softer to keep front decks neutral)
  const limeStripL = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 0.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.14, 0.22, 0.03), side: THREE.DoubleSide })
  );
  limeStripL.position.set(-9.8, -0.9, -3.5);
  limeStripL.lookAt(0, 0, -2);
  envScene.add(limeStripL);

  const limeStripR = limeStripL.clone();
  limeStripR.position.set(9.8, -0.9, -3.5);
  limeStripR.lookAt(0, 0, -2);
  envScene.add(limeStripR);

  return envScene;
}

export function buildStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = createStudioEnvironmentScene();
  const target = pmrem.fromScene(envScene, 0.038);

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  pmrem.dispose();
  return target;
}

function makeWingSlatBacklightTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Even, gentle upward lime-green grazing wash along the lower slat cove (~35% softer)
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(17, 18, 20, 0)');
  grad.addColorStop(0.58, 'rgba(17, 18, 20, 0)');
  grad.addColorStop(0.85, 'rgba(255, 198, 140, 0.07)');
  grad.addColorStop(1.0, 'rgba(255, 198, 140, 0.19)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeContactShadowTexture(baseRing = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'black');
  if (baseRing) {
    grad.addColorStop(1.06 / 1.3, 'black');
    grad.addColorStop(1.18 / 1.3, 'rgba(0, 0, 0, 0.5)');
  } else {
    grad.addColorStop(0.64, 'black');
    grad.addColorStop(0.8, 'rgba(0, 0, 0, 0.78)');
    grad.addColorStop(0.94, 'rgba(0, 0, 0, 0.12)');
  }
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type AmphitheaterArchitectureRig = {
  group: THREE.Group;
  dispose: () => void;
};

export function createAmphitheaterArchitecture(plinths: { root: THREE.Group; spec: { podiumRadius: number } }[]): AmphitheaterArchitectureRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Smooth black floor. Only studio lighting and the environment drive the sheen.
  const floorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#050505',
      roughness: 0.25,
      metalness: 0.1,
      clearcoat: 0.8,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.15,
    })
  );
  const floorGeo = trackGeo(new THREE.CircleGeometry(15.2, 84));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, AMPHITHEATER_FLOOR_Y, AMPHITHEATER_CENTER_Z);
  floor.receiveShadow = true;
  group.add(floor);

  // Architectural dark charcoal & gunmetal materials
  const matteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111214',
      roughness: 0.84,
      metalness: 0.12,
      envMapIntensity: 0.35,
      side: THREE.BackSide,
    })
  );

  const centerPanelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#171a21',
      roughness: 0.72,
      metalness: 0.18,
      envMapIntensity: 0.45,
      side: THREE.BackSide,
    })
  );

  // Keep the faces near black beneath the spotlights. The separate edge
  // strips define the tiers, and the treads still carry the plinth shadows.
  const stepRiserMat = trackMat(new THREE.MeshBasicMaterial({
    color: '#060708', side: THREE.DoubleSide, toneMapped: false,
  }));
  const stepTreadMat = trackMat(new THREE.MeshBasicMaterial({
    color: '#0d0e10', side: THREE.DoubleSide, toneMapped: false,
  }));

  const footprints = plinths.map(() => new THREE.Vector3());
  stepTreadMat.onBeforeRender = () => {
    plinths.forEach(({root, spec}, i) => {
      footprints[i].set(root.position.x, root.position.z, root.visible ? spec.podiumRadius * root.scale.x : -1);
    });
  };
  stepTreadMat.onBeforeCompile = shader => {
    shader.uniforms.footprints = { value: footprints };
    shader.vertexShader = 'varying vec2 treadXZ;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        treadXZ = (modelMatrix * vec4(position, 1.0)).xz;
      `);
    shader.fragmentShader = `varying vec2 treadXZ;
      uniform vec3 footprints[${footprints.length}];\n` +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        for (int i = 0; i < ${footprints.length}; ++i) {
          if (footprints[i].z <= 0.0) continue;
          float distanceToBase = distance(treadXZ, footprints[i].xy) - footprints[i].z;
          outgoingLight *= mix(0.4, 1.0, smoothstep(0.06, 0.3, distanceToBase / footprints[i].z));
        }
        #include <opaque_fragment>
      `);
  };

  // 2. Three sweeping curved amphitheater step tiers
  const arcHalfAngle = 0.64 * Math.PI;
  const arcLength = arcHalfAngle * 2;
  const cylThetaStart = Math.PI - arcHalfAngle;
  // RingGeometry sweeps counter-clockwise from +X; align arc center along -Z (floor.rotation.x = -PI/2 maps +Y to -Z)
  const ringThetaStart = Math.PI / 2 - arcHalfAngle;

  const steps: { innerR: number; outerR: number; topY: number; height: number }[] = [
    { innerR: 5.55, outerR: 6.7, topY: AMPHITHEATER_FLOOR_Y + 0.34, height: 0.34 },
    { innerR: 6.7, outerR: 8.2, topY: AMPHITHEATER_FLOOR_Y + 0.68, height: 0.34 },
    { innerR: 8.2, outerR: 11.25, topY: AMPHITHEATER_FLOOR_Y + 1.02, height: 0.34 },
  ];

  const edgeMat = trackMat(new THREE.MeshBasicMaterial({
    color: '#2a2a2a', transparent: true, opacity: 0.4, depthWrite: false,
    vertexColors: true, toneMapped: false,
  }));
  steps.forEach((step) => {
    // Riser cylinder facing inward toward the pit
    const riser = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(step.innerR, step.innerR, step.height, 84, 1, true, cylThetaStart, arcLength)),
      stepRiserMat
    );
    riser.position.set(0, step.topY - step.height / 2, AMPHITHEATER_CENTER_Z);
    group.add(riser);

    // Step tread surface
    const tread = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(step.innerR - 0.04, step.outerR, 84, 1, ringThetaStart, arcLength)),
      stepTreadMat
    );
    tread.rotation.x = -Math.PI / 2;
    tread.position.set(0, step.topY, AMPHITHEATER_CENTER_Z);
    tread.receiveShadow = true;
    group.add(tread);

    // Overhanging bullnose edge lip
    const bullnose = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(step.innerR - 0.015, 0.032, 10, 96, arcLength)),
      stepRiserMat
    );
    bullnose.rotation.x = Math.PI / 2;
    bullnose.rotation.z = Math.PI / 2 - arcHalfAngle;
    bullnose.position.set(0, step.topY - 0.012, AMPHITHEATER_CENTER_Z);
    group.add(bullnose);

    // Fade each guide into the dark tread toward the back of the room.
    const arc = arcHalfAngle - 0.68;
    for (const start of [ringThetaStart, Math.PI / 2 + 0.68]) {
      const edgeGeo = trackGeo(new THREE.TorusGeometry(step.innerR - 0.044, 0.009, 6, 40, arc));
      const uv = edgeGeo.getAttribute('uv');
      const rgba = new THREE.BufferAttribute(new Float32Array(uv.count * 4), 4);
      for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i);
        const distanceFromBack = start === ringThetaStart ? 1 - u : u;
        rgba.setXYZW(i, 1, 1, 1, THREE.MathUtils.smoothstep(distanceFromBack, 0, 0.55));
      }
      edgeGeo.setAttribute('color', rgba);
      const edge = new THREE.Mesh(edgeGeo, edgeMat);
      edge.rotation.set(-Math.PI / 2, 0, start);
      edge.position.set(0, step.topY + 0.006, AMPHITHEATER_CENTER_Z);
      group.add(edge);
    }
  });

  // 3. Curved matte-charcoal outer rear wall enclosing the amphitheater (set deep so logo sits far clear)
  const wallR = 11.4;
  const wallH = 7.8;
  const wallArc = 1.42 * Math.PI;
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(wallR, wallR, wallH, 84, 1, true, Math.PI - wallArc / 2, wallArc)),
    matteWallMat
  );
  backWall.position.set(0, AMPHITHEATER_FLOOR_Y + wallH / 2 + 0.9, AMPHITHEATER_CENTER_Z);
  group.add(backWall);

  // Smooth dark architectural center panel framing the STINNZO wall logo (center z = -7.65)
  const centerBayArc = 0.27 * Math.PI;
  const centerBay = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(10.85, 10.85, 6.2, 48, 1, true, Math.PI - centerBayArc / 2, centerBayArc)),
    centerPanelMat
  );
  centerBay.position.set(0, AMPHITHEATER_FLOOR_Y + 3.9, AMPHITHEATER_CENTER_Z);
  group.add(centerBay);

  // Subtle upward lime-green grazing wash behind the left & right slatted acoustic wings
  const wingGlowTex = trackTex(makeWingSlatBacklightTexture());
  const wingWashMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: wingGlowTex,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    })
  );

  const wingSpan = 0.36 * Math.PI;
  const wingOffset = 0.145 * Math.PI;
  for (const dir of [-1, 1]) {
    const startTheta = dir < 0 ? Math.PI - wingOffset - wingSpan : Math.PI + wingOffset;
    const wash = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(11.15, 11.15, 5.4, 36, 1, true, startTheta, wingSpan)),
      wingWashMat
    );
    wash.position.set(0, AMPHITHEATER_FLOOR_Y + 3.55, AMPHITHEATER_CENTER_Z);
    group.add(wash);
  }

  // 4. Vertical 3D ribbed dark charcoal acoustic fins along both curved wings (1 InstancedMesh draw call)
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.14, 5.8, 0.62));
  const slatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#23282f',
      roughness: 0.65,
      metalness: 0.25,
      envMapIntensity: 0.85,
    })
  );

  const angles: number[] = [];
  const slatsPerWing = 28;
  const angleMin = 0.145 * Math.PI;
  const angleMax = 0.56 * Math.PI;
  for (let i = 0; i < slatsPerWing; i++) {
    const a = angleMin + (i / (slatsPerWing - 1)) * (angleMax - angleMin);
    angles.push(-a, a);
  }

  const slatMesh = new THREE.InstancedMesh(slatGeo, slatMat, angles.length);
  const dummy = new THREE.Object3D();
  const slatR = 10.65;
  angles.forEach((a, idx) => {
    const sx = Math.sin(a) * slatR;
    const sz = AMPHITHEATER_CENTER_Z - Math.cos(a) * slatR;
    dummy.position.set(sx, AMPHITHEATER_FLOOR_Y + 3.65, sz);
    dummy.rotation.set(0, -a + Math.sign(a) * 0.22, 0);
    dummy.updateMatrix();
    slatMesh.setMatrixAt(idx, dummy.matrix);
  });
  slatMesh.instanceMatrix.needsUpdate = true;
  group.add(slatMesh);

  // Follow the slats' curvature. The upper tread conceals the bottom of each fin.
  const trimMat = trackMat(new THREE.MeshStandardMaterial({
    color: '#08090a', metalness: 0.68, roughness: 0.44,
  }));
  const trimHeight = 0.105;
  const slatTop = AMPHITHEATER_FLOOR_Y + 3.65 + slatGeo.parameters.height / 2;
  const slatFoot = steps[steps.length - 1].topY;
  const margin = 0.014;
  for (const start of [-Math.PI / 2 - angleMax, -Math.PI / 2 + angleMin]) {
    const end = start + angleMax - angleMin;
    const profile = new THREE.Shape();
    profile.absarc(0, 0, slatR + 0.33, start - margin, end + margin, false);
    profile.absarc(0, 0, slatR - 0.34, end + margin, start - margin, true);
    profile.closePath();
    const trimGeo = trackGeo(new THREE.ExtrudeGeometry(profile, {
      depth: trimHeight, bevelEnabled: false, curveSegments: 32,
    }));
    trimGeo.rotateX(Math.PI / 2);
    for (const y of [slatTop + 0.012, slatFoot + trimHeight]) {
      const bar = new THREE.Mesh(trimGeo, trimMat);
      bar.position.set(0, y, AMPHITHEATER_CENTER_Z);
      group.add(bar);
    }
  }

  // 5. Sweeping curved ceiling soffit cove & circular overhead LED ring
  const soffitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#131518',
      roughness: 0.62,
      metalness: 0.35,
      envMapIntensity: 0.5,
      side: THREE.DoubleSide,
    })
  );
  const ceilingCenterZ = -1.85;
  const ceilingY = 4.52;

  const outerSoffit = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(6.1, 12.6, 84)),
    soffitMat
  );
  outerSoffit.rotation.x = Math.PI / 2;
  outerSoffit.position.set(0, ceilingY, ceilingCenterZ);
  group.add(outerSoffit);

  const innerCoveDrop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(6.1, 6.1, 0.42, 84, 1, true)),
    soffitMat
  );
  innerCoveDrop.position.set(0, ceilingY + 0.19, ceilingCenterZ);
  group.add(innerCoveDrop);

  const overheadLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f5ebd6',
      emissive: new THREE.Color('#f5ebd6'),
      emissiveIntensity: 1.4,
      roughness: 0.24,
      metalness: 0,
      toneMapped: false,
    })
  );

  overheadLedMat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight = totalEmissiveRadiance;
      #include <opaque_fragment>
    `);
  };
  const overheadRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(6.18, 0.055, 14, 120)),
    overheadLedMat
  );
  overheadRing.rotation.x = Math.PI / 2;
  overheadRing.position.set(0, ceilingY - 0.02, ceilingCenterZ);
  group.add(overheadRing);

  // Recessed ceiling spotlight housings along the upper cove arc
  const puckMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#fff5e0'),
      emissiveIntensity: 2.2,
      toneMapped: false,
    })
  );
  const bezelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#202226',
      metalness: 0.75,
      roughness: 0.3,
    })
  );
  for (const px of [-3.9, 0, 3.9]) {
    const pz = px === 0 ? -6.9 : -5.45;
    const housing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.15, 0.12, 24)), bezelMat);
    housing.position.set(px, ceilingY - 0.05, pz);
    const bulbDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.11, 20)), puckMat);
    bulbDisc.rotation.x = Math.PI / 2;
    bulbDisc.position.set(px, ceilingY - 0.112, pz);
    group.add(housing, bulbDisc);
  }

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return { group, dispose };
}
