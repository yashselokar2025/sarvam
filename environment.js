import * as THREE from 'three';

/**
 * Generates a seamless procedural marble texture with organic veining.
 */
function createMarbleTexture(baseHex, veinHex, accentHex) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Soft cloudy patches
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 40 + Math.random() * 110;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.035)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Organic veins
  const drawVeins = (count, color, maxWidth, alpha) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < count; i++) {
      let x = Math.random() * size;
      let y = Math.random() * size;
      let angle = Math.random() * Math.PI * 2;
      ctx.lineWidth = 0.5 + Math.random() * maxWidth;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 26; s++) {
        angle += (Math.random() - 0.5) * 0.65;
        x += Math.cos(angle) * 18;
        y += Math.sin(angle) * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  drawVeins(24, veinHex, 2.2, 0.28);
  drawVeins(10, accentHex, 1.1, 0.18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a brushed aged-brass texture.
 */
function createBrassTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9c7838';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const shade = 120 + Math.floor(Math.random() * 45);
    ctx.fillStyle = `rgba(${shade}, ${Math.floor(shade * 0.76)}, ${Math.floor(shade * 0.34)}, 0.18)`;
    ctx.fillRect(0, y, size, 1);
  }

  // Subtle patina spots
  for (let i = 0; i < 30; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 8 + Math.random() * 24;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(32, 48, 44, 0.22)');
    g.addColorStop(1, 'rgba(32, 48, 44, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStudioMaterials() {
  const darkMarbleTex = createMarbleTexture('#161d22', '#2f4b52', '#c89648');
  const lightMarbleTex = createMarbleTexture('#c4c9c7', '#7b8a8c', '#b48a4a');
  const brassTex = createBrassTexture();

  const darkMarble = new THREE.MeshPhysicalMaterial({
    map: darkMarbleTex,
    color: 0xdbe6ea,
    roughness: 0.26,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });

  const lightMarble = new THREE.MeshPhysicalMaterial({
    map: lightMarbleTex,
    color: 0xe4e8e6,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });

  const agedBrass = new THREE.MeshStandardMaterial({
    map: brassTex,
    color: 0xd4a656,
    roughness: 0.34,
    metalness: 0.88,
  });

  const darkBronze = new THREE.MeshStandardMaterial({
    map: brassTex,
    color: 0x6c532e,
    roughness: 0.42,
    metalness: 0.82,
  });

  const amberEmissive = new THREE.MeshStandardMaterial({
    color: 0xf0ad4e,
    emissive: 0xe6952e,
    emissiveIntensity: 1.35,
    roughness: 0.3,
    metalness: 0.4,
  });

  const tealEmissive = new THREE.MeshStandardMaterial({
    color: 0x52d1d1,
    emissive: 0x2ca8a8,
    emissiveIntensity: 1.25,
    roughness: 0.3,
    metalness: 0.4,
  });

  return {
    darkMarble,
    lightMarble,
    agedBrass,
    darkBronze,
    amberEmissive,
    tealEmissive,
  };
}

/**
 * Builds a giant chessboard receding into darkness, with brass trim.
 */
export function createChessboard(materials) {
  const boardGroup = new THREE.Group();
  const gridCount = 16;
  const tileSize = 1.65;
  const tileGeom = new THREE.BoxGeometry(tileSize - 0.03, 0.16, tileSize - 0.03);

  const darkTiles = new THREE.InstancedMesh(
    tileGeom,
    materials.darkMarble,
    (gridCount * gridCount) / 2
  );
  const lightTiles = new THREE.InstancedMesh(
    tileGeom,
    new THREE.MeshPhysicalMaterial({
      map: materials.lightMarble.map,
      color: 0x738285,
      roughness: 0.35,
      metalness: 0.06,
      clearcoat: 0.35,
    }),
    (gridCount * gridCount) / 2
  );

  darkTiles.receiveShadow = true;
  lightTiles.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let dIdx = 0;
  let lIdx = 0;
  const half = (gridCount - 1) * 0.5;

  for (let gx = 0; gx < gridCount; gx++) {
    for (let gz = 0; gz < gridCount; gz++) {
      dummy.position.set((gx - half) * tileSize, -0.08, (gz - half) * tileSize);
      dummy.updateMatrix();
      if ((gx + gz) % 2 === 0) {
        darkTiles.setMatrixAt(dIdx++, dummy.matrix);
      } else {
        lightTiles.setMatrixAt(lIdx++, dummy.matrix);
      }
    }
  }

  boardGroup.add(darkTiles, lightTiles);

  // Subtle brass grout bed underneath
  const bedGeom = new THREE.PlaneGeometry(gridCount * tileSize, gridCount * tileSize);
  const bedMat = new THREE.MeshStandardMaterial({
    color: 0x2a2012,
    roughness: 0.5,
    metalness: 0.7,
  });
  const bed = new THREE.Mesh(bedGeom, bedMat);
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = -0.02;
  bed.receiveShadow = true;
  boardGroup.add(bed);

  return boardGroup;
}

/**
 * Builds soft volumetric god-ray cones and seamless looping dust motes.
 */
export function createAtmosphere(scene) {
  const group = new THREE.Group();

  // Soft volumetric god-ray cones
  const rayCanvas = document.createElement('canvas');
  rayCanvas.width = 64;
  rayCanvas.height = 256;
  const rctx = rayCanvas.getContext('2d');
  const grad = rctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(226, 164, 71, 0.22)');
  grad.addColorStop(0.55, 'rgba(62, 168, 168, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  rctx.fillStyle = grad;
  rctx.fillRect(0, 0, 64, 256);

  const rayTex = new THREE.CanvasTexture(rayCanvas);
  const rayMat = new THREE.MeshBasicMaterial({
    map: rayTex,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const raySpecs = [
    { x: -2.4, y: 5.5, z: -2.0, rz: -0.35, rx: 0.18, rTop: 0.4, rBot: 2.6, h: 11 },
    { x: 1.8, y: 5.8, z: -3.2, rz: 0.25, rx: 0.22, rTop: 0.5, rBot: 3.1, h: 12 },
    { x: 0.2, y: 6.2, z: -1.4, rz: -0.1, rx: 0.12, rTop: 0.35, rBot: 2.2, h: 11 },
  ];

  for (const s of raySpecs) {
    const geom = new THREE.CylinderGeometry(s.rTop, s.rBot, s.h, 24, 1, true);
    const mesh = new THREE.Mesh(geom, rayMat);
    mesh.position.set(s.x, s.y, s.z);
    mesh.rotation.set(s.rx, 0, s.rz);
    group.add(mesh);
  }

  // Dust motes (looping cleanly over 6s via periodic trig)
  const count = 320;
  const positions = new Float32Array(count * 3);
  const basePos = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 9.5;
    const y = 0.25 + Math.random() * 4.8;
    const z = (Math.random() - 0.5) * 9.5;
    basePos[i * 3] = x;
    basePos[i * 3 + 1] = y;
    basePos[i * 3 + 2] = z;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const dustGeom = new THREE.BufferGeometry();
  dustGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  // Soft circular particle sprite
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 32;
  pCanvas.height = 32;
  const pctx = pCanvas.getContext('2d');
  const pg = pctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  pg.addColorStop(0, 'rgba(255, 224, 170, 0.95)');
  pg.addColorStop(0.5, 'rgba(130, 210, 210, 0.35)');
  pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  pctx.fillStyle = pg;
  pctx.fillRect(0, 0, 32, 32);

  const dustMat = new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(pCanvas),
    size: 0.065,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const dust = new THREE.Points(dustGeom, dustMat);
  group.add(dust);
  scene.add(group);

  return {
    update(loopT) {
      const angle = loopT * Math.PI * 2;
      const attr = dustGeom.getAttribute('position');
      for (let i = 0; i < count; i++) {
        const ph = phases[i];
        attr.array[i * 3] = basePos[i * 3] + Math.sin(angle + ph) * 0.14;
        attr.array[i * 3 + 1] = basePos[i * 3 + 1] + Math.cos(angle + ph * 1.3) * 0.09;
        attr.array[i * 3 + 2] = basePos[i * 3 + 2] + Math.sin(angle * 2 + ph) * 0.08;
      }
      attr.needsUpdate = true;
    },
  };
}

/**
 * Sets up the deep teal-and-amber cinematic lighting rig.
 */
export function createCinematicLights(scene) {
  const hemi = new THREE.HemisphereLight(0x2d6b75, 0x1a120b, 0.65);
  scene.add(hemi);

  // Warm amber key light
  const keyLight = new THREE.SpotLight(0xffb866, 48, 22, Math.PI / 4.2, 0.55, 1.3);
  keyLight.position.set(-3.4, 5.6, 3.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1.5;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  // Deep teal fill light
  const fillLight = new THREE.PointLight(0x2899a4, 14, 16, 1.4);
  fillLight.position.set(3.8, 2.5, 2.6);
  scene.add(fillLight);

  // Crisp emissive-style rim light from behind
  const rimLight = new THREE.SpotLight(0x4be0dc, 55, 18, Math.PI / 3.5, 0.45, 1.2);
  rimLight.position.set(1.6, 3.8, -3.6);
  scene.add(rimLight);

  // Secondary warm amber under-rim
  const amberRim = new THREE.PointLight(0xe59235, 12, 12, 1.5);
  amberRim.position.set(-2.2, 1.4, -2.8);
  scene.add(amberRim);

  return {
    keyLight,
    fillLight,
    rimLight,
    amberRim,
    reset() {
      keyLight.intensity = 48;
      keyLight.penumbra = 0.55;
      rimLight.intensity = 55;
      amberRim.intensity = 12;
    },
  };
}
