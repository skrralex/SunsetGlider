import * as THREE from 'three';

export function createRings(scene, ringAnchors) {
  const ringGroup = new THREE.Group();
  scene.add(ringGroup);

  const matRing = new THREE.MeshStandardMaterial({
    color: 0xffd773,
    emissive: 0xff9f45,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.35,
    flatShading: true,
  });

  const matStar = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffcf6e,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    flatShading: true,
  });

  const torusGeo = new THREE.TorusGeometry(4.4, 0.36, 6, 16);
  const starGeo = new THREE.OctahedronGeometry(0.95, 0);

  // Add a few extra sky-trail rings between islands
  const extraAnchors = [
    { pos: new THREE.Vector3(65, 28, -95), yaw: 0.8 },
    { pos: new THREE.Vector3(-80, 26, -75), yaw: -0.6 },
    { pos: new THREE.Vector3(85, 24, 125), yaw: 2.1 },
    { pos: new THREE.Vector3(-95, 30, 145), yaw: -2.2 },
    { pos: new THREE.Vector3(0, 22, -25), yaw: 0.0 },
  ];

  const allAnchors = [...ringAnchors, ...extraAnchors];
  const rings = [];

  for (const anchor of allAnchors) {
    const holder = new THREE.Group();
    holder.position.copy(anchor.pos);
    holder.rotation.y = anchor.yaw;

    const torus = new THREE.Mesh(torusGeo, matRing);
    const star = new THREE.Mesh(starGeo, matStar);
    holder.add(torus, star);
    ringGroup.add(holder);

    rings.push({
      mesh: holder,
      star,
      baseY: anchor.pos.y,
      cooldown: 0,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function update(time, dt, playerPos, onCollect) {
    for (const r of rings) {
      if (r.cooldown > 0) {
        r.cooldown -= dt;
        if (r.cooldown <= 0) {
          r.cooldown = 0;
          r.mesh.visible = true;
          r.mesh.scale.setScalar(1);
        }
        continue;
      }

      // Gentle bobbing & spinning star inside ring
      r.mesh.position.y = r.baseY + Math.sin(time * 1.8 + r.phase) * 0.9;
      r.star.rotation.y += dt * 2.2;
      r.star.rotation.x += dt * 1.1;

      if (playerPos.distanceToSquared(r.mesh.position) < 6.4 * 6.4) {
        r.cooldown = 16.0;
        r.mesh.visible = false;
        onCollect();
      }
    }
  }

  return { update };
}
