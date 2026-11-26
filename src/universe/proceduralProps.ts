import * as THREE from 'three';

/**
 * 6-part Geodesic Observatory Satellite orbiting Aetheris
 */
export function createObservatorySatellite(): {
  group: THREE.Group;
  beamGroup: THREE.Group;
} {
  const group = new THREE.Group();

  const goldFoil = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.9,
    roughness: 0.22,
  });
  const titanium = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.28,
  });
  const solarBlue = new THREE.MeshStandardMaterial({
    color: 0x0f294a,
    metalness: 0.65,
    roughness: 0.16,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.25,
  });
  const opticGlass = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    metalness: 0.1,
    roughness: 0.05,
    clearcoat: 1.0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.6,
  });

  // 1. Primary hexagonal bus
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 6), goldFoil);
  group.add(bus);

  // 2. Docking ring collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 12, 24), titanium);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = -0.15;
  group.add(collar);

  // 3. Parabolic high-gain dish (LatheGeometry)
  const dishPoints = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.12, 0.02),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.26, 0.1),
  ];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPoints, 24), titanium);
  dish.position.y = 0.22;
  dish.rotation.x = Math.PI;
  group.add(dish);

  // 4. Optical emitter lens
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), opticGlass);
  lens.position.y = -0.2;
  group.add(lens);

  // 5 & 6. Twin solar wing arrays
  const wingGeo = new THREE.BoxGeometry(0.68, 0.015, 0.22);
  const leftWing = new THREE.Mesh(wingGeo, solarBlue);
  leftWing.position.set(-0.54, 0, 0);
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, solarBlue);
  rightWing.position.set(0.54, 0, 0);
  group.add(rightWing);

  // Struts
  const strutGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8);
  strutGeo.rotateZ(Math.PI / 2);
  const strut = new THREE.Mesh(strutGeo, titanium);
  group.add(strut);

  // Telemetry laser beam group (points down toward Aetheris)
  const beamGroup = new THREE.Group();
  const beamGeo = new THREE.CylinderGeometry(0.012, 0.05, 1.8, 12, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = -1.1;
  beamGroup.add(beam);
  group.add(beamGroup);

  return { group, beamGroup };
}

/**
 * 5-part Thermal Extraction Spire hovering over Pyros IV
 */
export function createThermalSpire(): THREE.Group {
  const group = new THREE.Group();

  const darkAlloy = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.85,
    roughness: 0.35,
  });
  const copperTrim = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.9,
    roughness: 0.2,
  });
  const plasmaCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfb923c,
  });

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 6), darkAlloy);
  spire.rotation.x = Math.PI;
  group.add(spire);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 10, 24), copperTrim);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  group.add(ring);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), plasmaCoreMat);
  core.position.y = -0.32;
  group.add(core);

  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.32, 0.14), darkAlloy);
    const angle = (i * Math.PI * 2) / 3;
    fin.position.set(Math.cos(angle) * 0.18, 0.05, Math.sin(angle) * 0.18);
    fin.rotation.y = -angle;
    group.add(fin);
  }

  return group;
}

/**
 * 6-part Bio-Dome Ark Station orbiting Veridia
 */
export function createBioDomeArk(): THREE.Group {
  const group = new THREE.Group();

  const titanium = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.25,
  });
  const bioCoreMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.4,
    metalness: 0.1,
    emissive: 0x34d399,
    emissiveIntensity: 0.75,
  });
  const glassDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0xa7f3d0,
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const habRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 14, 32), titanium);
  habRing.rotation.x = Math.PI / 2;
  group.add(habRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 24), titanium);
  innerRing.rotation.x = Math.PI / 2;
  group.add(innerRing);

  const bioCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), bioCoreMat);
  group.add(bioCore);

  const glassDome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 20), glassDomeMat);
  glassDome.renderOrder = 2;
  group.add(glassDome);

  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.64, 8), titanium);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = (i * Math.PI) / 4;
    group.add(spoke);
  }

  return group;
}

/**
 * 3-axis Kinetic Containment Array around Obsidian Vault
 */
export function createContainmentArray(planetRadius: number): {
  group: THREE.Group;
  rings: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const rings: THREE.Mesh[] = [];

  const configs = [
    { radius: planetRadius * 1.38, tube: 0.055, color: 0x94a3b8, emissive: 0x1d4ed8 },
    { radius: planetRadius * 1.56, tube: 0.045, color: 0xf59e0b, emissive: 0x7c3aed },
    { radius: planetRadius * 1.74, tube: 0.04, color: 0x38bdf8, emissive: 0x0284c7 },
  ];

  configs.forEach((cfg, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      metalness: 0.92,
      roughness: 0.18,
      emissive: cfg.emissive,
      emissiveIntensity: 0.35,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 64), mat);
    ring.rotation.set(idx * 0.45, idx * 0.7, 0);

    // Add 4 calibration node beacons around each gimbal ring
    const nodeMat = new THREE.MeshBasicMaterial({ color: cfg.color });
    for (let n = 0; n < 4; n++) {
      const angle = (n * Math.PI) / 2;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), nodeMat);
      node.position.set(Math.cos(angle) * cfg.radius, Math.sin(angle) * cfg.radius, 0);
      ring.add(node);
    }

    rings.push(ring);
    group.add(ring);
  });

  return { group, rings };
}

/**
 * 12 Harmonic Monolith Resonators orbiting Lumina
 */
export function createHarmonicCrown(planetRadius: number): THREE.Group {
  const group = new THREE.Group();
  const count = 12;
  const orbitR = planetRadius * 1.58;

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    metalness: 0.75,
    roughness: 0.15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
  });

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const monolith = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), crystalMat);
    monolith.scale.set(0.7, 2.1, 0.7);
    monolith.position.set(
      Math.cos(angle) * orbitR,
      Math.sin(angle * 2) * 0.32,
      Math.sin(angle) * orbitR
    );
    monolith.lookAt(0, 0, 0);
    monolith.userData.baseY = monolith.position.y;
    monolith.userData.phase = angle;
    group.add(monolith);
  }

  return group;
}

/**
 * 5 Distinct Hidden Discoverable Cosmic Relics (3-8 part composite models)
 */
export function createHiddenArtifactModel(id: string, accentHex: string): THREE.Group {
  const group = new THREE.Group();
  const accent = new THREE.Color(accentHex);

  const brushedGold = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.92,
    roughness: 0.2,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.85,
    roughness: 0.3,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: accent,
  });

  if (id === 'voyager-probe') {
    const dishPoints = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.32, 0.05),
      new THREE.Vector2(0.62, 0.2),
    ];
    const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPoints, 28), brushedGold);
    dish.rotation.x = Math.PI / 2;
    group.add(dish);

    const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 10), darkMetal);
    bus.rotation.x = Math.PI / 2;
    bus.position.z = -0.18;
    group.add(bus);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.35, 8), darkMetal);
    mast.rotation.z = Math.PI / 2;
    mast.position.set(0.65, 0, -0.2);
    group.add(mast);

    const rtg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 8), darkMetal);
    rtg.rotation.z = -Math.PI / 3;
    rtg.position.set(-0.48, -0.28, -0.2);
    group.add(rtg);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), glowMat);
    beacon.position.set(0, 0, 0.24);
    group.add(beacon);
  } else if (id === 'obsidian-monolith') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.65, 0.14), darkMetal);
    group.add(slab);

    for (let i = -1; i <= 1; i++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.16), glowMat);
      band.position.y = i * 0.42;
      group.add(band);
    }

    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
    crown.position.y = 1.15;
    group.add(crown);
  } else if (id === 'chrono-astrolabe') {
    for (let i = 0; i < 3; i++) {
      const r = 0.45 + i * 0.22;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.032, 12, 40),
        i === 1 ? brushedGold : darkMetal
      );
      ring.rotation.set(i * 0.6, i * 0.8, 0);
      group.add(ring);
    }
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), glowMat);
    group.add(core);
  } else if (id === 'dyson-relay') {
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), glowMat);
    group.add(hub);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 6), brushedGold);
      petal.rotation.x = Math.PI / 2;
      petal.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
      petal.lookAt(0, 0, 0);
      group.add(petal);
    }
  } else {
    // Elysian Prism Spore
    const center = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat);
    center.scale.set(0.8, 1.5, 0.8);
    group.add(center);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 5), brushedGold);
      shard.position.set(Math.cos(a) * 0.42, Math.sin(a * 2) * 0.15, Math.sin(a) * 0.42);
      shard.lookAt(0, 0, 0);
      group.add(shard);
    }
  }

  // Subtle outer beacon halo ring for visual discoverability
  const haloRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.12, 32),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  haloRing.name = 'artifactHalo';
  group.add(haloRing);

  return group;
}
