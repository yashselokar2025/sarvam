import * as THREE from 'three';

/**
 * Smooth bump curve in [0, 1] that starts and ends at 0.
 */
function smoothBump(t, start, peak, end) {
  if (t <= start || t >= end) return 0;
  const u = t < peak
    ? (t - start) / (peak - start)
    : 1 - (t - peak) / (end - peak);
  return u * u * (3 - 2 * u);
}

/**
 * Creates the shared sculptural pedestal so all six pieces read as one set.
 */
function createSharedPedestal(materials, radius = 0.54) {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius, 0.14, 16),
    materials.darkMarble
  );
  plinth.position.y = 0.07;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const brassRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.9, 0.025, 12, 32),
    materials.agedBrass
  );
  brassRing.rotation.x = Math.PI / 2;
  brassRing.position.y = 0.15;
  brassRing.castShadow = true;

  const upperStep = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.76, radius * 0.88, 0.1, 16),
    materials.darkBronze
  );
  upperStep.position.y = 0.2;
  upperStep.castShadow = true;

  group.add(plinth, brassRing, upperStep);
  return group;
}

function createLatheBody(points, material, segments = 28) {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y));
  const geom = new THREE.LatheGeometry(vecs, segments);
  const mesh = new THREE.Mesh(geom, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export const CHARACTER_META = {
  king: {
    name: 'King',
    trait: 'ROYALTY',
    desc: 'Heavy, slow, commanding — slowly raises a hand and the board trembles.',
  },
  queen: {
    name: 'Queen',
    trait: 'REGAL DOMINANCE',
    desc: 'Sharp, elegant, dangerous — tilts her head and the light sharpens.',
  },
  bishop: {
    name: 'Bishop',
    trait: 'DEVOTED',
    desc: 'Serene, gliding, mystical — glides forward without moving legs.',
  },
  knight: {
    name: 'Knight',
    trait: 'AGGRESSIVE',
    desc: 'Restless, charging, impatient — paws the ground twice then lunges half a step.',
  },
  rook: {
    name: 'Rook',
    trait: 'CALM',
    desc: 'Immovable, silent, defensive — rotates its shoulders and locks in with a stone thud.',
  },
  pawn: {
    name: 'Pawn',
    trait: 'UNDERDOG',
    desc: 'Nervous, brave, eager — looks left, right, then squares up nervously.',
  },
};

function buildKing(materials) {
  const root = new THREE.Group();
  root.add(createSharedPedestal(materials, 0.58));

  const body = createLatheBody(
    [
      [0.44, 0.25],
      [0.39, 0.55],
      [0.31, 1.05],
      [0.36, 1.48],
      [0.24, 1.72],
      [0.27, 1.85],
      [0.0, 1.88],
    ],
    materials.darkMarble
  );
  root.add(body);

  // Broad royal mantle / shoulders
  const mantle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.48, 0.42, 12),
    materials.darkBronze
  );
  mantle.position.y = 1.42;
  mantle.castShadow = true;
  root.add(mantle);

  // Brass collar & emissive band
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.032, 12, 32),
    materials.agedBrass
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.66;
  root.add(collar);

  // Head & Crown
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.22, 0.34, 12),
    materials.lightMarble
  );
  head.position.y = 1.98;
  head.castShadow = true;
  root.add(head);

  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.2, 0.26, 8),
    materials.agedBrass
  );
  crown.position.y = 2.24;
  crown.castShadow = true;
  root.add(crown);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    materials.amberEmissive
  );
  orb.position.y = 2.48;
  root.add(orb);

  // Articulated right arm/hand for the signature beat
  const armPivot = new THREE.Group();
  armPivot.position.set(0.38, 1.54, 0.05);

  const upperArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.065, 0.46, 10),
    materials.darkMarble
  );
  upperArm.position.set(0.06, -0.2, 0);
  upperArm.rotation.z = 0.14;
  upperArm.castShadow = true;

  const gauntlet = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.22, 0.13),
    materials.agedBrass
  );
  gauntlet.position.set(0.1, -0.45, 0.04);
  gauntlet.castShadow = true;

  armPivot.add(upperArm, gauntlet);
  root.add(armPivot);

  return {
    mesh: root,
    update(t, ctx) {
      // Heavy slow breathing
      const breath = Math.sin(t * Math.PI * 2) * 0.015;
      body.scale.set(1 + breath * 0.4, 1, 1 + breath * 0.4);

      // Signature beat: slowly raises right hand, board trembles
      const lift = smoothBump(t, 0.18, 0.52, 0.88);
      armPivot.rotation.x = -lift * 1.35;
      armPivot.rotation.z = lift * 0.25;

      const tremorPhase = smoothBump(t, 0.42, 0.56, 0.74);
      const tremor = Math.sin(t * Math.PI * 36) * 0.028 * tremorPhase;
      ctx.board.position.y = tremor;
      ctx.cameraShake.set(tremor * 0.5, tremor * 0.8, 0);
    },
  };
}

function buildQueen(materials) {
  const root = new THREE.Group();
  root.add(createSharedPedestal(materials, 0.53));

  const body = createLatheBody(
    [
      [0.42, 0.25],
      [0.34, 0.58],
      [0.19, 1.08],
      [0.26, 1.48],
      [0.15, 1.72],
      [0.0, 1.75],
    ],
    materials.darkMarble
  );
  root.add(body);

  // Sharp brass collar blades
  const collar = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.24, 6),
    materials.agedBrass
  );
  collar.rotation.x = Math.PI;
  collar.position.y = 1.62;
  collar.castShadow = true;
  root.add(collar);

  // Articulated Head + Sharp Crown
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.78;

  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.17, 0.3, 12),
    materials.lightMarble
  );
  head.position.y = 0.15;
  head.castShadow = true;
  headPivot.add(head);

  const coronet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.15, 0.12, 8),
    materials.agedBrass
  );
  coronet.position.y = 0.34;
  headPivot.add(coronet);

  // Sharp spire points
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.2, 4),
      materials.agedBrass
    );
    spire.position.set(Math.cos(a) * 0.15, 0.46, Math.sin(a) * 0.15);
    spire.castShadow = true;
    headPivot.add(spire);
  }

  const jewel = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.06, 0),
    materials.tealEmissive
  );
  jewel.position.y = 0.56;
  headPivot.add(jewel);

  root.add(headPivot);

  return {
    mesh: root,
    update(t, ctx) {
      // Signature beat: tilts head sharply and light sharpens
      const tilt = smoothBump(t, 0.24, 0.52, 0.82);
      headPivot.rotation.z = -tilt * 0.28;
      headPivot.rotation.y = tilt * 0.22;

      ctx.lights.keyLight.intensity = 48 + tilt * 52;
      ctx.lights.keyLight.penumbra = 0.55 - tilt * 0.4;
      ctx.lights.rimLight.intensity = 55 + tilt * 65;
    },
  };
}

function buildBishop(materials) {
  const root = new THREE.Group();
  root.add(createSharedPedestal(materials, 0.5));

  const robe = createLatheBody(
    [
      [0.4, 0.25],
      [0.36, 0.6],
      [0.28, 1.15],
      [0.24, 1.55],
      [0.16, 1.72],
      [0.0, 1.74],
    ],
    materials.darkMarble
  );
  root.add(robe);

  // Mystical teal emissive band around robe
  const runeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.018, 10, 32),
    materials.tealEmissive
  );
  runeRing.rotation.x = Math.PI / 2;
  runeRing.position.y = 1.25;
  root.add(runeRing);

  // Mitre head
  const mitre = new THREE.Mesh(
    new THREE.ConeGeometry(0.19, 0.54, 12),
    materials.lightMarble
  );
  mitre.position.y = 1.98;
  mitre.castShadow = true;
  root.add(mitre);

  const brassTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.024, 10, 24),
    materials.agedBrass
  );
  brassTrim.rotation.x = Math.PI / 2;
  brassTrim.position.y = 1.73;
  root.add(brassTrim);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 12),
    materials.agedBrass
  );
  finial.position.y = 2.28;
  root.add(finial);

  return {
    mesh: root,
    update(t) {
      // Signature beat: glides forward smoothly without moving legs
      const glide = smoothBump(t, 0.15, 0.5, 0.85);
      root.position.z = glide * 0.62;
      root.position.y = Math.sin(t * Math.PI * 2) * 0.04 + glide * 0.06;
      root.rotation.x = glide * 0.06;
    },
  };
}

function buildKnight(materials) {
  const root = new THREE.Group();
  root.add(createSharedPedestal(materials, 0.54));

  // Broad armored torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.34, 0.85, 10),
    materials.darkMarble
  );
  torso.position.y = 0.72;
  torso.castShadow = true;
  root.add(torso);

  // Neck & Sculpted Equine Helm
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 1.15, 0);

  const neck = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.55, 0.34),
    materials.darkMarble
  );
  neck.position.set(0, 0.22, 0.04);
  neck.rotation.x = 0.22;
  neck.castShadow = true;

  const snout = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.24, 0.44),
    materials.lightMarble
  );
  snout.position.set(0, 0.46, 0.26);
  snout.rotation.x = 0.42;
  snout.castShadow = true;

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.23, 0.04, 0.12),
    materials.amberEmissive
  );
  visor.position.set(0, 0.52, 0.24);

  // Brass crest mane plates
  for (let i = 0; i < 4; i++) {
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.14, 0.14),
      materials.agedBrass
    );
    plate.position.set(0, 0.18 + i * 0.14, -0.14);
    plate.rotation.x = -0.3;
    neckGroup.add(plate);
  }

  neckGroup.add(neck, snout, visor);
  root.add(neckGroup);

  // Articulated fore-leg for pawing the ground twice
  const foreLeg = new THREE.Group();
  foreLeg.position.set(0.2, 0.58, 0.22);

  const legMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.05, 0.36, 8),
    materials.agedBrass
  );
  legMesh.position.y = -0.18;
  legMesh.castShadow = true;
  foreLeg.add(legMesh);
  root.add(foreLeg);

  return {
    mesh: root,
    update(t) {
      // Two restless paws, then a half-step lunge
      const paw1 = smoothBump(t, 0.08, 0.16, 0.24);
      const paw2 = smoothBump(t, 0.26, 0.34, 0.42);
      const lunge = smoothBump(t, 0.48, 0.64, 0.88);

      foreLeg.rotation.x = -(paw1 + paw2) * 0.75;
      root.position.z = lunge * 0.52;
      root.position.y = lunge * 0.06;
      neckGroup.rotation.x = (paw1 + paw2) * 0.12 - lunge * 0.18;
    },
  };
}

function buildRook(materials) {
  const root = new THREE.Group();
  root.add(createSharedPedestal(materials, 0.56));

  // Monolithic tower base
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.4, 1.05, 12),
    materials.darkMarble
  );
  tower.position.y = 0.76;
  tower.castShadow = true;
  root.add(tower);

  const midBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.1, 12),
    materials.agedBrass
  );
  midBand.position.y = 1.3;
  root.add(midBand);

  // Articulated rotating turret/shoulders
  const turret = new THREE.Group();
  turret.position.y = 1.36;

  const upperBlock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.34, 0.42, 8),
    materials.lightMarble
  );
  upperBlock.position.y = 0.21;
  upperBlock.castShadow = true;
  turret.add(upperBlock);

  const slit = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.05, 0.05),
    materials.amberEmissive
  );
  slit.position.set(0, 0.24, 0.35);
  turret.add(slit);

  // Crenellations (battlements)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const merlon = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.18, 0.12),
      materials.agedBrass
    );
    merlon.position.set(Math.cos(a) * 0.29, 0.5, Math.sin(a) * 0.29);
    merlon.rotation.y = -a;
    merlon.castShadow = true;
    turret.add(merlon);
  }

  root.add(turret);

  return {
    mesh: root,
    update(t, ctx) {
      // Signature beat: rotates shoulders and locks into place with a stone thud
      const rotPhase = smoothBump(t, 0.18, 0.48, 0.85);
      turret.rotation.y = rotPhase * 0.55;

      const thud = smoothBump(t, 0.47, 0.51, 0.58);
      turret.position.y = 1.36 - thud * 0.045;
      ctx.board.position.y = -thud * 0.03;
      ctx.cameraShake.set(0, -thud * 0.025, 0);
    },
  };
}

function buildPawn(materials) {
  const root = new THREE.Group();
  root.add(createSharedPedestal(materials, 0.44));

  const body = createLatheBody(
    [
      [0.32, 0.24],
      [0.26, 0.52],
      [0.18, 0.92],
      [0.21, 1.12],
      [0.14, 1.24],
      [0.0, 1.25],
    ],
    materials.darkMarble
  );
  root.add(body);

  // Small brass buckler/chestplate
  const buckler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.05, 8),
    materials.agedBrass
  );
  buckler.rotation.x = Math.PI / 2;
  buckler.position.set(0, 0.96, 0.21);
  buckler.castShadow = true;
  root.add(buckler);

  // Articulated domed helm head
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.28;

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 18, 16),
    materials.lightMarble
  );
  head.position.y = 0.14;
  head.castShadow = true;

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.035, 0.06),
    materials.tealEmissive
  );
  visor.position.set(0, 0.16, 0.16);

  headPivot.add(head, visor);
  root.add(headPivot);

  return {
    mesh: root,
    update(t) {
      // Signature beat: looks left, right, then squares up nervously
      const lookLeft = smoothBump(t, 0.08, 0.18, 0.28);
      const lookRight = smoothBump(t, 0.28, 0.38, 0.48);
      const squareUp = smoothBump(t, 0.54, 0.68, 0.88);

      headPivot.rotation.y = lookLeft * 0.48 - lookRight * 0.48;
      root.position.y = squareUp * 0.06;
      root.rotation.x = -squareUp * 0.07;
      body.scale.set(1 + squareUp * 0.04, 1 + squareUp * 0.04, 1 + squareUp * 0.04);
    },
  };
}

export function createCharacters(materials) {
  return {
    king: buildKing(materials),
    queen: buildQueen(materials),
    bishop: buildBishop(materials),
    knight: buildKnight(materials),
    rook: buildRook(materials),
    pawn: buildPawn(materials),
  };
}
