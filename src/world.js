import * as THREE from 'three';

// Deterministic pseudo-random helper for consistent scenic placement
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(scene) {
  const rand = mulberry32(4207);
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Shared flat-shaded materials
  const matSand = new THREE.MeshStandardMaterial({ color: 0xefd097, roughness: 0.9, flatShading: true });
  const matGrass = new THREE.MeshStandardMaterial({ color: 0x76a366, roughness: 0.85, flatShading: true });
  const matGrassLight = new THREE.MeshStandardMaterial({ color: 0x91b870, roughness: 0.85, flatShading: true });
  const matRock = new THREE.MeshStandardMaterial({ color: 0x7c7285, roughness: 0.92, flatShading: true });
  const matSnow = new THREE.MeshStandardMaterial({ color: 0xfff3eb, roughness: 0.75, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x8c5a3c, roughness: 0.9, flatShading: true });
  const matPine = new THREE.MeshStandardMaterial({ color: 0x3b6e52, roughness: 0.85, flatShading: true });
  const matPalmLeaf = new THREE.MeshStandardMaterial({ color: 0x5d9c59, roughness: 0.8, flatShading: true });
  const matCottageWall = new THREE.MeshStandardMaterial({ color: 0xfff0dd, roughness: 0.85, flatShading: true });
  const matRoof = new THREE.MeshStandardMaterial({ color: 0xd96b57, roughness: 0.8, flatShading: true });
  const matWindow = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xffb347,
    emissiveIntensity: 1.1,
    flatShading: true,
  });
  const matBeacon = new THREE.MeshBasicMaterial({ color: 0xffe49e });
  const matWaterfall = new THREE.MeshStandardMaterial({
    color: 0x9be6eb,
    emissive: 0x4ca8b8,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    transparent: true,
    opacity: 0.84,
    flatShading: true,
  });
  const matCloud = new THREE.MeshStandardMaterial({
    color: 0xffdfd4,
    emissive: 0x704258,
    emissiveIntensity: 0.18,
    roughness: 0.95,
    flatShading: true,
  });

  // Collect instances for trees, bushes & rocks for strong mobile 60 FPS performance
  const pinePositions = [];
  const palmPositions = [];
  const rockPositions = [];
  const bushPositions = [];

  // Animated props
  const windmills = [];
  const beacons = [];
  const waterfalls = [];
  const birdFlocks = [];
  const clouds = [];
  const balloons = [];
  const sailboats = [];

  // Collision & ring placement data
  const islandColliders = [];
  const ringAnchors = [];

  // Island definitions (hand-tuned scenic archipelago)
  const islandSpecs = [
    { x: 0, z: -135, radius: 56, height: 42, type: 'mountain', arch: true, waterfall: true, lighthouse: false, windmill: true },
    { x: 145, z: -90, radius: 44, height: 22, type: 'tropical', arch: false, waterfall: false, lighthouse: true, windmill: false },
    { x: 215, z: 65, radius: 50, height: 34, type: 'mountain', arch: true, waterfall: false, lighthouse: false, windmill: true },
    { x: 120, z: 195, radius: 42, height: 18, type: 'tropical', arch: false, waterfall: false, lighthouse: false, windmill: true },
    { x: -30, z: 230, radius: 58, height: 46, type: 'mountain', arch: false, waterfall: true, lighthouse: false, windmill: false },
    { x: -175, z: 155, radius: 45, height: 26, type: 'tropical', arch: true, waterfall: false, lighthouse: true, windmill: false },
    { x: -230, z: -15, radius: 48, height: 30, type: 'mountain', arch: false, waterfall: false, lighthouse: false, windmill: true },
    { x: -150, z: -160, radius: 40, height: 20, type: 'tropical', arch: false, waterfall: false, lighthouse: true, windmill: false },
    // Outer scenic islands
    { x: 310, z: -220, radius: 52, height: 38, type: 'mountain', arch: true, waterfall: false, lighthouse: false, windmill: false },
    { x: -320, z: -210, radius: 46, height: 28, type: 'tropical', arch: false, waterfall: false, lighthouse: true, windmill: false },
    { x: 330, z: 220, radius: 48, height: 32, type: 'mountain', arch: false, waterfall: false, lighthouse: false, windmill: true },
    { x: -310, z: 270, radius: 54, height: 40, type: 'mountain', arch: true, waterfall: false, lighthouse: false, windmill: false },
  ];

  // Helper to build a cozy cottage
  function createCottage() {
    const group = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 3.6), matCottageWall);
    base.position.y = 1.4;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.4, 4), matRoof);
    roof.position.y = 4.0;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.2), matWindow);
    win.position.set(0, 1.5, 1.82);
    group.add(win);
    return group;
  }

  // Helper to build a spinning windmill
  function createWindmill() {
    const group = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.5, 9, 7), matCottageWall);
    tower.position.y = 4.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.2, 7), matRoof);
    cap.position.y = 10.0;
    cap.castShadow = true;
    group.add(cap);

    const rotor = new THREE.Group();
    rotor.position.set(0, 7.6, 1.8);
    const bladeGeo = new THREE.BoxGeometry(0.9, 5.2, 0.14);
    for (let i = 0; i < 4; i++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = (i * Math.PI) / 2;
      const blade = new THREE.Mesh(bladeGeo, matCottageWall);
      blade.position.y = 2.8;
      blade.castShadow = true;
      bladeWrap.add(blade);
      rotor.add(bladeWrap);
    }
    group.add(rotor);
    windmills.push(rotor);
    return group;
  }

  // Helper to build a lighthouse with rotating glowing beacon
  function createLighthouse() {
    const group = new THREE.Group();
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 7, 8), matCottageWall);
    lower.position.y = 3.5;
    lower.castShadow = true;
    group.add(lower);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.6, 4.5, 8), matRoof);
    stripe.position.y = 9.2;
    stripe.castShadow = true;
    group.add(stripe);

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.8, 8), matBeacon);
    lantern.position.y = 12.2;
    group.add(lantern);

    const topCap = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.6, 8), matRoof);
    topCap.position.y = 13.8;
    group.add(topCap);

    // Subtle rotating light beam cone
    const beamPivot = new THREE.Group();
    beamPivot.position.y = 12.2;
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffe69c,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(4.5, 22, 10, 1, true), beamMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.x = 11;
    beamPivot.add(beam);
    group.add(beamPivot);
    beacons.push(beamPivot);

    return group;
  }

  // Helper to build a wooden dock
  function createDock() {
    const group = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, 11), matWood);
    deck.position.set(0, 1.1, 5.5);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    for (let z = 2; z <= 10; z += 4) {
      for (const x of [-1.2, 1.2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.8, 5), matWood);
        post.position.set(x, 0.2, z);
        group.add(post);
      }
    }

    // Cozy glowing lantern at the end of the dock
    const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.2, 5), matWood);
    lanternPost.position.set(1.2, 2.2, 10.2);
    group.add(lanternPost);
    const lanternGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), matWindow);
    lanternGlow.position.set(1.2, 3.4, 10.2);
    group.add(lanternGlow);

    return group;
  }

  // Helper to build a natural stone arch to fly through
  function createStoneArch(archRadius = 11) {
    const group = new THREE.Group();
    const segs = 9;
    for (let i = 0; i < segs; i++) {
      const t = (i / (segs - 1)) * Math.PI;
      const ax = Math.cos(t) * archRadius;
      const ay = Math.sin(t) * archRadius;
      const block = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 + (i === 0 || i === segs - 1 ? 1.2 : 0), 0), matRock);
      block.position.set(ax, ay, 0);
      block.rotation.set(rand() * 2, rand() * 2, rand() * 2);
      block.scale.set(1.1, 1.35, 1.1);
      block.castShadow = true;
      block.receiveShadow = true;
      group.add(block);
    }
    return group;
  }

  // Build each island
  for (const spec of islandSpecs) {
    const island = new THREE.Group();
    island.position.set(spec.x, 0, spec.z);
    worldGroup.add(island);

    // Sandy base
    const sandBase = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.radius * 0.82, spec.radius, 4.2, 9),
      matSand
    );
    sandBase.position.y = 0.6;
    sandBase.receiveShadow = true;
    sandBase.castShadow = true;
    island.add(sandBase);

    // Layered grassy hills
    const hill1 = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.radius * 0.56, spec.radius * 0.78, 6.5, 8),
      matGrass
    );
    hill1.position.y = 4.6;
    hill1.receiveShadow = true;
    hill1.castShadow = true;
    island.add(hill1);

    const hill2 = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.radius * 0.34, spec.radius * 0.52, 7.0, 7),
      matGrassLight
    );
    hill2.position.set(spec.radius * 0.08, 9.2, -spec.radius * 0.06);
    hill2.receiveShadow = true;
    hill2.castShadow = true;
    island.add(hill2);

    // Main mountain peak
    const peakHeight = spec.height;
    const peakGeo = new THREE.ConeGeometry(spec.radius * 0.38, peakHeight, 7);
    const peak = new THREE.Mesh(peakGeo, spec.type === 'mountain' ? matRock : matGrass);
    peak.position.set(-spec.radius * 0.1, 8 + peakHeight * 0.45, spec.radius * 0.05);
    peak.castShadow = true;
    peak.receiveShadow = true;
    island.add(peak);

    // Snowy cap on tall mountains
    if (spec.type === 'mountain' && peakHeight >= 32) {
      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(spec.radius * 0.15, peakHeight * 0.38, 7),
        matSnow
      );
      snowCap.position.set(peak.position.x, peak.position.y + peakHeight * 0.31, peak.position.z);
      snowCap.castShadow = true;
      island.add(snowCap);
    }

    // Ring anchor above the peak
    ringAnchors.push({
      pos: new THREE.Vector3(spec.x + peak.position.x, 12 + peakHeight * 0.95 + 10, spec.z + peak.position.z),
      yaw: rand() * Math.PI * 2,
    });

    // Natural stone arch
    if (spec.arch) {
      const arch = createStoneArch(10.5);
      const archAngle = rand() * Math.PI * 2;
      const archDist = spec.radius * 0.48;
      const ax = Math.cos(archAngle) * archDist;
      const az = Math.sin(archAngle) * archDist;
      arch.position.set(ax, 5.5, az);
      arch.rotation.y = archAngle + Math.PI / 2;
      island.add(arch);

      ringAnchors.push({
        pos: new THREE.Vector3(spec.x + ax, 11.5, spec.z + az),
        yaw: arch.rotation.y,
      });
    }

    // Cascading waterfall
    if (spec.waterfall) {
      const wfGroup = new THREE.Group();
      const wfX = peak.position.x + spec.radius * 0.18;
      const wfZ = peak.position.z + spec.radius * 0.18;
      const wfHeight = peakHeight * 0.65;
      const stream = new THREE.Mesh(new THREE.BoxGeometry(3.6, wfHeight, 1.4), matWaterfall);
      stream.position.set(wfX, wfHeight * 0.5 + 2, wfZ);
      stream.rotation.y = 0.6;
      wfGroup.add(stream);

      const foam = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.8, 1.2, 7), matSnow);
      foam.position.set(wfX + 0.6, 1.4, wfZ + 0.6);
      wfGroup.add(foam);

      island.add(wfGroup);
      waterfalls.push({ stream, baseY: stream.position.y });
    }

    // Cozy cottage on grassy terrace
    const cottage = createCottage();
    cottage.position.set(spec.radius * 0.28, 7.6, spec.radius * 0.22);
    cottage.rotation.y = rand() * Math.PI * 2;
    island.add(cottage);

    // Windmill
    if (spec.windmill) {
      const wm = createWindmill();
      wm.position.set(-spec.radius * 0.32, 7.4, -spec.radius * 0.22);
      wm.rotation.y = rand() * Math.PI * 2;
      island.add(wm);
    }

    // Lighthouse near shore
    if (spec.lighthouse) {
      const lh = createLighthouse();
      lh.position.set(spec.radius * 0.55, 2.4, -spec.radius * 0.35);
      island.add(lh);
    }

    // Wooden dock extending into water
    const dockAngle = rand() * Math.PI * 2;
    const dock = createDock();
    dock.position.set(Math.cos(dockAngle) * spec.radius * 0.88, 0, Math.sin(dockAngle) * spec.radius * 0.88);
    dock.rotation.y = -dockAngle + Math.PI / 2;
    island.add(dock);

    // Scatter trees and rocks for instancing
    const treeCount = spec.type === 'mountain' ? 16 : 12;
    for (let t = 0; t < treeCount; t++) {
      const ang = rand() * Math.PI * 2;
      const dist = (0.28 + rand() * 0.48) * spec.radius;
      const tx = spec.x + Math.cos(ang) * dist;
      const tz = spec.z + Math.sin(ang) * dist;
      const ty = dist < spec.radius * 0.45 ? 11.2 : 6.6;
      const scale = 0.75 + rand() * 0.6;
      if (spec.type === 'mountain') {
        pinePositions.push({ x: tx, y: ty, z: tz, scale, rot: rand() * Math.PI });
      } else {
        palmPositions.push({ x: tx, y: ty - 1.2, z: tz, scale, rot: rand() * Math.PI * 2 });
      }
    }

    for (let r = 0; r < 6; r++) {
      const ang = rand() * Math.PI * 2;
      const dist = (0.55 + rand() * 0.35) * spec.radius;
      rockPositions.push({
        x: spec.x + Math.cos(ang) * dist,
        y: 2.2,
        z: spec.z + Math.sin(ang) * dist,
        scale: 0.9 + rand() * 1.4,
        rot: rand() * Math.PI,
      });
    }

    // Cozy flowering bushes on grassy hills
    for (let b = 0; b < 10; b++) {
      const ang = rand() * Math.PI * 2;
      const dist = (0.25 + rand() * 0.44) * spec.radius;
      bushPositions.push({
        x: spec.x + Math.cos(ang) * dist,
        y: dist < spec.radius * 0.42 ? 12.2 : 7.6,
        z: spec.z + Math.sin(ang) * dist,
        scale: 0.7 + rand() * 0.75,
      });
    }

    // Flocks of low-poly birds soaring near each island
    const flock = new THREE.Group();
    const birdCount = 4 + Math.floor(rand() * 3);
    const birds = [];
    for (let b = 0; b < birdCount; b++) {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 4), matSnow);
      body.rotation.x = Math.PI / 2;
      bird.add(body);

      const leftWing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.45), matSnow);
      leftWing.position.set(-0.55, 0, 0);
      const rightWing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.45), matSnow);
      rightWing.position.set(0.55, 0, 0);
      bird.add(leftWing, rightWing);

      const orbitAngle = (b / birdCount) * Math.PI * 2;
      const orbitRadius = spec.radius * (0.65 + rand() * 0.45);
      birds.push({
        mesh: bird,
        leftWing,
        rightWing,
        angle: orbitAngle,
        radius: orbitRadius,
        height: 24 + peakHeight * 0.45 + rand() * 14,
        speed: 0.28 + rand() * 0.14,
        phase: rand() * 6.28,
      });
      flock.add(bird);
    }
    flock.position.set(spec.x, 0, spec.z);
    worldGroup.add(flock);
    birdFlocks.push(birds);

    islandColliders.push({
      x: spec.x,
      z: spec.z,
      radius: spec.radius,
      peakHeight,
      peakOffsetX: peak.position.x,
      peakOffsetZ: peak.position.z,
    });
  }

  // Instanced Pine Trees (trunk + 2 foliage cones)
  if (pinePositions.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 2.4, 5);
    trunkGeo.translate(0, 1.2, 0);
    const cone1Geo = new THREE.ConeGeometry(1.8, 3.6, 6);
    cone1Geo.translate(0, 3.6, 0);
    const cone2Geo = new THREE.ConeGeometry(1.3, 3.0, 6);
    cone2Geo.translate(0, 5.4, 0);

    const pineTrunks = new THREE.InstancedMesh(trunkGeo, matWood, pinePositions.length);
    const pineCones1 = new THREE.InstancedMesh(cone1Geo, matPine, pinePositions.length);
    const pineCones2 = new THREE.InstancedMesh(cone2Geo, matPine, pinePositions.length);
    pineCones1.castShadow = true;
    pineCones2.castShadow = true;

    const dummy = new THREE.Object3D();
    pinePositions.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      pineTrunks.setMatrixAt(i, dummy.matrix);
      pineCones1.setMatrixAt(i, dummy.matrix);
      pineCones2.setMatrixAt(i, dummy.matrix);
    });
    worldGroup.add(pineTrunks, pineCones1, pineCones2);
  }

  // Instanced Palm Trees (angled trunk + crown)
  if (palmPositions.length > 0) {
    const pTrunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 5.2, 5);
    pTrunkGeo.translate(0, 2.6, 0);
    pTrunkGeo.rotateZ(0.14);
    const pCrownGeo = new THREE.DodecahedronGeometry(1.8, 0);
    pCrownGeo.scale(1.35, 0.55, 1.35);
    pCrownGeo.translate(-0.7, 5.2, 0);

    const palmTrunks = new THREE.InstancedMesh(pTrunkGeo, matWood, palmPositions.length);
    const palmCrowns = new THREE.InstancedMesh(pCrownGeo, matPalmLeaf, palmPositions.length);
    palmCrowns.castShadow = true;

    const dummy = new THREE.Object3D();
    palmPositions.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      palmTrunks.setMatrixAt(i, dummy.matrix);
      palmCrowns.setMatrixAt(i, dummy.matrix);
    });
    worldGroup.add(palmTrunks, palmCrowns);
  }

  // Instanced Rocks
  if (rockPositions.length > 0) {
    const rockGeo = new THREE.DodecahedronGeometry(1.6, 0);
    const rockInst = new THREE.InstancedMesh(rockGeo, matRock, rockPositions.length);
    rockInst.castShadow = true;
    rockInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    rockPositions.forEach((r, i) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(r.rot, r.rot * 0.7, 0);
      dummy.scale.set(r.scale, r.scale * 0.75, r.scale);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
    });
    worldGroup.add(rockInst);
  }

  // Instanced Flowering Bushes
  if (bushPositions.length > 0) {
    const bushGeo = new THREE.DodecahedronGeometry(1.1, 0);
    const matBush = new THREE.MeshStandardMaterial({ color: 0x5c9456, roughness: 0.85, flatShading: true });
    const matBlossom = new THREE.MeshStandardMaterial({ color: 0xffb3a7, roughness: 0.7, flatShading: true });
    const bushInst = new THREE.InstancedMesh(bushGeo, matBush, bushPositions.length);
    const blossomGeo = new THREE.OctahedronGeometry(0.45, 0);
    blossomGeo.translate(0.35, 0.75, 0.25);
    const blossomInst = new THREE.InstancedMesh(blossomGeo, matBlossom, bushPositions.length);

    const dummy = new THREE.Object3D();
    bushPositions.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      bushInst.setMatrixAt(i, dummy.matrix);
      blossomInst.setMatrixAt(i, dummy.matrix);
    });
    worldGroup.add(bushInst, blossomInst);
  }

  // Drifting Hot Air Balloons
  const balloonColors = [0xff8c75, 0xffcf6e, 0xc39bd3, 0x76c7b7, 0xffa894, 0xf7b267];
  for (let i = 0; i < 6; i++) {
    const bGroup = new THREE.Group();
    const envMat = new THREE.MeshStandardMaterial({
      color: balloonColors[i % balloonColors.length],
      roughness: 0.65,
      flatShading: true,
    });
    const envelope = new THREE.Mesh(new THREE.SphereGeometry(5.2, 8, 6), envMat);
    envelope.scale.set(1, 1.22, 1);
    envelope.position.y = 7.5;
    envelope.castShadow = true;
    bGroup.add(envelope);

    const burner = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), matWindow);
    burner.position.y = 1.6;
    bGroup.add(burner);

    const basket = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 2.0), matWood);
    basket.position.y = 0;
    basket.castShadow = true;
    bGroup.add(basket);

    const bx = (rand() - 0.5) * 460;
    const bz = (rand() - 0.5) * 460;
    const by = 42 + rand() * 34;
    bGroup.position.set(bx, by, bz);
    worldGroup.add(bGroup);
    balloons.push({
      mesh: bGroup,
      baseY: by,
      phase: rand() * Math.PI * 2,
      speedX: (rand() - 0.5) * 1.6,
      speedZ: (rand() - 0.5) * 1.6,
    });
  }

  // Cute Low-Poly Sailboats on the Ocean
  for (let i = 0; i < 7; i++) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 6.2), matWood);
    hull.position.y = 0.6;
    hull.castShadow = true;
    boat.add(hull);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.4, 5), matWood);
    mast.position.set(0, 4.0, 0.2);
    boat.add(mast);

    const sailMat = i % 2 === 0 ? matCottageWall : matRoof;
    const sailGeo = new THREE.ConeGeometry(2.6, 5.2, 3);
    sailGeo.scale(0.15, 1, 1);
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.position.set(0, 4.2, -0.4);
    sail.castShadow = true;
    boat.add(sail);

    const angle = (i / 7) * Math.PI * 2 + 0.3;
    const dist = 95 + rand() * 170;
    boat.position.set(Math.cos(angle) * dist, 0.2, Math.sin(angle) * dist);
    boat.rotation.y = angle + Math.PI / 2;
    worldGroup.add(boat);
    sailboats.push({
      mesh: boat,
      centerAngle: angle,
      dist,
      speed: 0.018 + rand() * 0.012,
      phase: rand() * Math.PI * 2,
    });
  }

  // Drifting puffy low-poly clouds
  for (let c = 0; c < 34; c++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(6 + rand() * 5, 0), matCloud);
      puff.position.set((p - puffs / 2) * 6.5, (rand() - 0.5) * 2.5, (rand() - 0.5) * 4);
      puff.scale.set(1.2, 0.75, 1.0);
      cloud.add(puff);
    }
    cloud.position.set((rand() - 0.5) * 900, 68 + rand() * 75, (rand() - 0.5) * 900);
    worldGroup.add(cloud);
    clouds.push({ mesh: cloud, speed: 1.4 + rand() * 2.2 });
  }

  // Subtle wind-stream particles around the player
  const windCount = 65;
  const windPositions = new Float32Array(windCount * 3);
  for (let i = 0; i < windCount; i++) {
    windPositions[i * 3] = (Math.random() - 0.5) * 70;
    windPositions[i * 3 + 1] = Math.random() * 45 + 6;
    windPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }
  const windGeo = new THREE.BufferGeometry();
  windGeo.setAttribute('position', new THREE.BufferAttribute(windPositions, 3));
  const windMat = new THREE.PointsMaterial({
    color: 0xffe8c7,
    size: 0.42,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const windParticles = new THREE.Points(windGeo, windMat);
  scene.add(windParticles);

  // Query approximate terrain height under (x, z) for gentle no-stress collision
  function getTerrainHeight(x, z) {
    let maxH = 0;
    for (const isl of islandColliders) {
      const dx = x - isl.x;
      const dz = z - isl.z;
      const distSq = dx * dx + dz * dz;
      if (distSq > isl.radius * isl.radius) continue;

      const dist = Math.sqrt(distSq);
      const norm = 1 - dist / isl.radius;
      let h = norm * 14;

      const pdx = x - (isl.x + isl.peakOffsetX);
      const pdz = z - (isl.z + isl.peakOffsetZ);
      const pDist = Math.sqrt(pdx * pdx + pdz * pdz);
      const peakRadius = isl.radius * 0.38;
      if (pDist < peakRadius) {
        const pNorm = 1 - pDist / peakRadius;
        h = Math.max(h, 8 + pNorm * isl.peakHeight);
      }
      if (h > maxH) maxH = h;
    }
    return maxH;
  }

  function update(time, dt, playerPos) {
    // Spin windmills
    for (const rotor of windmills) {
      rotor.rotation.z -= dt * 1.35;
    }

    // Rotate lighthouse beacons
    for (const beam of beacons) {
      beam.rotation.y += dt * 0.85;
    }

    // Shimmer waterfalls
    for (const wf of waterfalls) {
      wf.stream.position.y = wf.baseY + Math.sin(time * 8) * 0.12;
    }

    // Animate flocks of birds
    for (const birds of birdFlocks) {
      for (const b of birds) {
        b.angle += b.speed * dt;
        const bx = Math.cos(b.angle) * b.radius;
        const bz = Math.sin(b.angle) * b.radius;
        b.mesh.position.set(bx, b.height + Math.sin(time * 2 + b.phase) * 1.4, bz);
        b.mesh.rotation.y = -b.angle;
        const flap = Math.sin(time * 10 + b.phase) * 0.55;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      }
    }

    // Drift clouds gently
    for (const c of clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 480) c.mesh.position.x = -480;
    }

    // Bob & drift hot air balloons
    for (const b of balloons) {
      b.mesh.position.y = b.baseY + Math.sin(time * 0.8 + b.phase) * 2.2;
      b.mesh.position.x += b.speedX * dt;
      b.mesh.position.z += b.speedZ * dt;
      b.mesh.rotation.y += dt * 0.12;
      if (b.mesh.position.x > 360) b.mesh.position.x = -360;
      if (b.mesh.position.x < -360) b.mesh.position.x = 360;
      if (b.mesh.position.z > 360) b.mesh.position.z = -360;
      if (b.mesh.position.z < -360) b.mesh.position.z = 360;
    }

    // Sailboats gliding & rocking on the waves
    for (const s of sailboats) {
      s.centerAngle += s.speed * dt;
      s.mesh.position.x = Math.cos(s.centerAngle) * s.dist;
      s.mesh.position.z = Math.sin(s.centerAngle) * s.dist;
      s.mesh.position.y = 0.25 + Math.sin(time * 1.4 + s.phase) * 0.45;
      s.mesh.rotation.y = -s.centerAngle;
      s.mesh.rotation.z = Math.sin(time * 1.8 + s.phase) * 0.08;
    }

    // Wrap wind particles around the player
    const posAttr = windGeo.attributes.position;
    for (let i = 0; i < windCount; i++) {
      let px = posAttr.getX(i);
      let py = posAttr.getY(i);
      let pz = posAttr.getZ(i);

      if (px - playerPos.x > 38) px -= 76;
      else if (px - playerPos.x < -38) px += 76;

      if (pz - playerPos.z > 38) pz -= 76;
      else if (pz - playerPos.z < -38) pz += 76;

      if (py - playerPos.y > 24) py -= 48;
      else if (py - playerPos.y < -24) py += 48;

      posAttr.setXYZ(i, px, py, pz);
    }
    posAttr.needsUpdate = true;
  }

  return { update, getTerrainHeight, ringAnchors };
}
