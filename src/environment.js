import * as THREE from 'three';

export function createEnvironment(scene) {
  // Exponential distance fog blending distant islands into the warm sunset horizon
  scene.fog = new THREE.FogExp2(0xe89b7e, 0.0021);

  // Sun direction: low golden-hour sun in the distance
  const sunDirection = new THREE.Vector3(0.45, 0.22, -0.86).normalize();

  // 1. Custom Gradient Sky Dome with glowing sun
  const skyGeo = new THREE.SphereGeometry(1400, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone() },
      uZenithColor: { value: new THREE.Color(0x473672) },
      uMidColor: { value: new THREE.Color(0xd97378) },
      uHorizonColor: { value: new THREE.Color(0xffbe7b) },
      uSunColor: { value: new THREE.Color(0xfff1c4) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.15, 1.0);

        // Smooth three-stop sunset gradient
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.26, h));
        col = mix(col, uZenithColor, smoothstep(0.22, 0.78, h));

        // Subtle warm glow around the sun
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 8.0) * 0.42 + pow(sunDot, 48.0) * 0.55;
        float disc = smoothstep(0.9965, 0.9988, sunDot);

        col += uSunColor * halo;
        col = mix(col, uSunColor, disc);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // 2. Hemisphere & Directional Sunset Lighting
  const hemiLight = new THREE.HemisphereLight(0xffcfa6, 0x245566, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffb86b, 2.2);
  sunLight.position.copy(sunDirection).multiplyScalar(220);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 480;
  const shadowExtent = 130;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // 3. Stylized Low-Poly Animated Ocean
  const oceanSize = 2200;
  const oceanSegments = 64;
  const cellSize = oceanSize / oceanSegments;
  const oceanGeo = new THREE.PlaneGeometry(oceanSize, oceanSize, oceanSegments, oceanSegments);
  oceanGeo.rotateX(-Math.PI / 2);

  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x1b6d78,
    emissive: 0x0b2530,
    emissiveIntensity: 0.4,
    roughness: 0.24,
    metalness: 0.18,
    flatShading: true,
  });

  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  const posAttr = oceanGeo.attributes.position;
  const vertexCount = posAttr.count;

  function update(time, playerPos) {
    // Keep sky dome centered on player
    skyDome.position.copy(playerPos);

    // Move shadow-casting directional light with player so shadows stay crisp
    sunLight.target.position.set(playerPos.x, 0, playerPos.z);
    sunLight.position.set(
      playerPos.x + sunDirection.x * 220,
      sunDirection.y * 220,
      playerPos.z + sunDirection.z * 220
    );

    // Snap ocean grid to cellSize increments around player for seamless infinite water
    const snapX = Math.floor(playerPos.x / cellSize) * cellSize;
    const snapZ = Math.floor(playerPos.z / cellSize) * cellSize;
    oceanMesh.position.set(snapX, 0, snapZ);

    // Animate gentle low-poly waves using world coordinates
    for (let i = 0; i < vertexCount; i++) {
      const wx = posAttr.getX(i) + snapX;
      const wz = posAttr.getZ(i) + snapZ;
      const wave1 = Math.sin(wx * 0.045 + time * 1.35) * 0.65;
      const wave2 = Math.cos(wz * 0.052 + time * 1.05) * 0.55;
      const wave3 = Math.sin((wx + wz) * 0.03 - time * 0.85) * 0.35;
      posAttr.setY(i, wave1 + wave2 + wave3);
    }
    posAttr.needsUpdate = true;
  }

  return { update, sunDirection };
}
