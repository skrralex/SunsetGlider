import * as THREE from 'three';

function createContrailRibbon(scene, color) {
  const maxPoints = 26;
  const positions = new Float32Array(maxPoints * 2 * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const indices = [];
  for (let i = 0; i < maxPoints - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  geo.setIndex(indices);

  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const history = [];

  function update(tipWorldPos, rightVec, widthScale, boostRatio) {
    history.unshift(tipWorldPos.clone());
    if (history.length > maxPoints) history.pop();

    mat.opacity = 0.28 + boostRatio * 0.32;

    const posAttr = geo.attributes.position;
    for (let i = 0; i < maxPoints; i++) {
      const pt = history[Math.min(i, history.length - 1)] || tipWorldPos;
      const taper = (1 - i / (maxPoints - 1)) * (0.14 + boostRatio * 0.14) * widthScale;
      const lx = pt.x - rightVec.x * taper;
      const ly = pt.y - rightVec.y * taper;
      const lz = pt.z - rightVec.z * taper;
      const rx = pt.x + rightVec.x * taper;
      const ry = pt.y + rightVec.y * taper;
      const rz = pt.z + rightVec.z * taper;

      posAttr.setXYZ(i * 2, lx, ly, lz);
      posAttr.setXYZ(i * 2 + 1, rx, ry, rz);
    }
    posAttr.needsUpdate = true;
  }

  return { update };
}

export function createPlayer(scene) {
  const root = new THREE.Group();
  root.position.set(0, 26, 40);
  scene.add(root);

  // Cute low-poly paper-glider / stylized bird-plane
  const glider = new THREE.Group();
  root.add(glider);

  const matBody = new THREE.MeshStandardMaterial({
    color: 0xfff7ec,
    roughness: 0.65,
    flatShading: true,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: 0xff8a70,
    roughness: 0.6,
    flatShading: true,
  });
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xffcf6e,
    emissive: 0xffa63b,
    emissiveIntensity: 0.25,
    roughness: 0.4,
    flatShading: true,
  });

  // Central fuselage
  const fuselageGeo = new THREE.ConeGeometry(0.45, 3.2, 4);
  fuselageGeo.rotateX(-Math.PI / 2);
  fuselageGeo.rotateZ(Math.PI / 4);
  const fuselage = new THREE.Mesh(fuselageGeo, matBody);
  fuselage.scale.set(0.75, 0.55, 1.0);
  fuselage.castShadow = true;
  glider.add(fuselage);

  // Left & Right swept paper wings
  const wingGeo = new THREE.BufferGeometry();
  const wingVerts = new Float32Array([
    // Left wing
    0, 0.05, -1.35,
    -2.2, -0.08, 0.95,
    0, 0.05, 0.75,
    // Right wing
    0, 0.05, -1.35,
    0, 0.05, 0.75,
    2.2, -0.08, 0.95,
  ]);
  wingGeo.setAttribute('position', new THREE.BufferAttribute(wingVerts, 3));
  wingGeo.computeVertexNormals();

  const wingsMat = new THREE.MeshStandardMaterial({
    color: 0xfff4e6,
    roughness: 0.6,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const wings = new THREE.Mesh(wingGeo, wingsMat);
  wings.castShadow = true;
  glider.add(wings);

  // Coral accent wingtips
  const tipGeo = new THREE.BoxGeometry(0.42, 0.08, 0.55);
  const leftTip = new THREE.Mesh(tipGeo, matAccent);
  leftTip.position.set(-1.95, -0.05, 0.8);
  leftTip.rotation.y = 0.35;
  const rightTip = new THREE.Mesh(tipGeo, matAccent);
  rightTip.position.set(1.95, -0.05, 0.8);
  rightTip.rotation.y = -0.35;
  glider.add(leftTip, rightTip);

  // Warm gold tail fin
  const tailGeo = new THREE.ConeGeometry(0.28, 0.85, 3);
  tailGeo.rotateX(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, matGold);
  tail.position.set(0, 0.22, 1.05);
  glider.add(tail);

  // Wingtip contrail markers
  const leftWingMarker = new THREE.Object3D();
  leftWingMarker.position.set(-2.15, -0.06, 0.92);
  glider.add(leftWingMarker);

  const rightWingMarker = new THREE.Object3D();
  rightWingMarker.position.set(2.15, -0.06, 0.92);
  glider.add(rightWingMarker);

  const leftTrail = createContrailRibbon(scene, 0xfff2dc);
  const rightTrail = createContrailRibbon(scene, 0xfff2dc);

  // Flight state (relaxed, cozy pacing)
  const state = {
    yaw: 0,
    pitch: 0.04,
    roll: 0,
    speed: 16,
    baseSpeed: 16,
    boostSpeed: 29,
    ringBoostTimer: 0,
    boostRatio: 0,
  };

  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const leftTipWorld = new THREE.Vector3();
  const rightTipWorld = new THREE.Vector3();

  function triggerRingBoost() {
    state.ringBoostTimer = 2.0;
  }

  function update(dt, input, getTerrainHeight, isPlaying) {
    if (state.ringBoostTimer > 0) {
      state.ringBoostTimer = Math.max(0, state.ringBoostTimer - dt);
    }

    const boosting = isPlaying && (input.boost || state.ringBoostTimer > 0);
    const targetSpeed = boosting ? state.boostSpeed : state.baseSpeed;
    state.speed = THREE.MathUtils.lerp(state.speed, targetSpeed, 1 - Math.exp(-3.5 * dt));
    state.boostRatio = THREE.MathUtils.clamp(
      (state.speed - state.baseSpeed) / (state.boostSpeed - state.baseSpeed),
      0,
      1
    );

    if (isPlaying) {
      // Smooth yaw & pitch from controls
      const turnRate = 1.45;
      const pitchRate = 1.15;
      state.yaw -= input.steerX * turnRate * dt;
      state.pitch += input.steerY * pitchRate * dt;

      // Gentle auto-leveling of pitch when no vertical input
      if (Math.abs(input.steerY) < 0.04) {
        state.pitch = THREE.MathUtils.lerp(state.pitch, 0.02, 1 - Math.exp(-1.4 * dt));
      }
      state.pitch = THREE.MathUtils.clamp(state.pitch, -0.65, 0.68);

      // Natural banking into turns + auto-leveling
      const targetRoll = -input.steerX * 0.68;
      state.roll = THREE.MathUtils.lerp(state.roll, targetRoll, 1 - Math.exp(-6.0 * dt));
    } else {
      // Gentle scenic idle glide before start
      state.yaw += dt * 0.14;
      state.pitch = 0.02;
      state.roll = -0.14;
    }

    // Soft upward lift if player gets close to the ocean
    if (root.position.y < 6.5) {
      const lift = (6.5 - root.position.y) * 0.55;
      state.pitch = Math.max(state.pitch, Math.min(0.35, lift * 0.25));
      root.position.y += lift * dt * 2.5;
    }

    // Gentle archipelago boundary breeze (curves player back if very far out)
    const distFromCenter = Math.hypot(root.position.x, root.position.z);
    if (distFromCenter > 440) {
      const toCenterYaw = Math.atan2(-root.position.x, -root.position.z);
      let diff = toCenterYaw - state.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.yaw += diff * dt * 0.9;
    }

    // Apply orientation & move forward
    root.rotation.order = 'YXZ';
    root.rotation.y = state.yaw;
    root.rotation.x = state.pitch;
    glider.rotation.z = state.roll;

    forward.set(0, 0, -1).applyEuler(root.rotation).normalize();
    root.position.addScaledVector(forward, state.speed * dt);

    // Ceiling & no-stress terrain graze bounce
    if (root.position.y > 145) {
      root.position.y = 145;
      state.pitch = Math.min(state.pitch, 0);
    }

    const groundH = getTerrainHeight(root.position.x, root.position.z);
    const minClearance = groundH + 2.6;
    if (root.position.y < minClearance) {
      root.position.y = THREE.MathUtils.lerp(root.position.y, minClearance + 0.8, 0.35);
      state.pitch = Math.max(state.pitch, 0.22);
    }

    // Update contrail ribbons
    right.set(1, 0, 0).applyQuaternion(glider.getWorldQuaternion(new THREE.Quaternion())).normalize();
    leftWingMarker.getWorldPosition(leftTipWorld);
    rightWingMarker.getWorldPosition(rightTipWorld);
    leftTrail.update(leftTipWorld, right, 1.0, state.boostRatio);
    rightTrail.update(rightTipWorld, right, 1.0, state.boostRatio);
  }

  return {
    root,
    state,
    update,
    triggerRingBoost,
  };
}
