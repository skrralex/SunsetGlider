import * as THREE from 'three';
import { createEnvironment } from './environment.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createRings } from './rings.js';
import { createControls } from './controls.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game-canvas');
const ringCountEl = document.getElementById('ring-count');
const muteBtn = document.getElementById('mute-btn');
const muteIcon = document.getElementById('mute-icon');
const settingsBtn = document.getElementById('settings-btn');
const settingsPanel = document.getElementById('settings-panel');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const invertYToggle = document.getElementById('invert-y-toggle');
const sensitivitySlider = document.getElementById('sensitivity-slider');
const boostBtn = document.getElementById('mobile-boost-btn');
const boostMeter = document.getElementById('boost-meter');
const startOverlay = document.getElementById('start-overlay');
const startBtn = document.getElementById('start-btn');

// Renderer with capped DPR for smooth 60 FPS on mobile & desktop
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 1800);

function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / h;
  // Slightly wider FOV in portrait mode so wings & islands stay nicely framed
  camera.fov = aspect < 1 ? 72 : 60;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
}
window.addEventListener('resize', handleResize);
handleResize();

// Build game systems
const environment = createEnvironment(scene);
const world = createWorld(scene);
const player = createPlayer(scene);
const rings = createRings(scene, world.ringAnchors);
const controls = createControls(canvas, boostBtn);
const audio = createAudio();

let isPlaying = false;
let ringCount = 0;

function startGame() {
  audio.unlock();
  isPlaying = true;
  startOverlay.classList.add('hidden');
}

startBtn.addEventListener('click', startGame);
window.addEventListener(
  'pointerdown',
  () => {
    audio.unlock();
  },
  { once: true }
);

// HUD interactions
muteBtn.addEventListener('click', () => {
  audio.unlock();
  const next = !audio.isMuted();
  audio.setMuted(next);
  muteIcon.textContent = next ? '🔇' : '🔊';
});

settingsBtn.addEventListener('click', () => {
  settingsPanel.classList.toggle('hidden');
});
closeSettingsBtn.addEventListener('click', () => {
  settingsPanel.classList.add('hidden');
});
invertYToggle.addEventListener('change', (e) => {
  controls.settings.invertY = e.target.checked;
});
sensitivitySlider.addEventListener('input', (e) => {
  controls.settings.sensitivity = parseFloat(e.target.value);
});

// Smooth chase camera state
const camPos = new THREE.Vector3(0, 32, 54);
const camLook = new THREE.Vector3(0, 26, 30);
const desiredOffset = new THREE.Vector3();
const desiredLook = new THREE.Vector3();

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  const input = controls.getInput(dt);
  player.update(dt, input, world.getTerrainHeight, isPlaying);

  // Update rings & handle collection
  rings.update(elapsed, dt, player.root.position, () => {
    ringCount += 1;
    ringCountEl.textContent = String(ringCount);
    player.triggerRingBoost();
    audio.playChime();
  });

  // Update environment, ocean, islands, birds, clouds
  environment.update(elapsed, player.root.position);
  world.update(elapsed, dt, player.root.position);
  audio.updateWind(player.state.boostRatio, isPlaying);

  // Show/hide boost indicator pill
  if (player.state.boostRatio > 0.25 && isPlaying) {
    boostMeter.classList.remove('hidden');
  } else {
    boostMeter.classList.add('hidden');
  }

  // Smooth third-person chase camera with dynamic FOV kick during boost
  const targetFov = (window.innerWidth / window.innerHeight < 1 ? 72 : 60) + player.state.boostRatio * 7;
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-5 * dt));
  camera.updateProjectionMatrix();

  desiredOffset
    .set(0, 3.2, 10.5 + player.state.boostRatio * 1.8)
    .applyEuler(new THREE.Euler(player.state.pitch * 0.55, player.state.yaw, 0, 'YXZ'))
    .add(player.root.position);

  // Keep camera above ocean waves
  desiredOffset.y = Math.max(desiredOffset.y, 2.4);

  camPos.lerp(desiredOffset, 1 - Math.exp(-7.5 * dt));
  camera.position.copy(camPos);

  desiredLook
    .set(0, 0.8, -14)
    .applyEuler(new THREE.Euler(player.state.pitch * 0.6, player.state.yaw, 0, 'YXZ'))
    .add(player.root.position);

  camLook.lerp(desiredLook, 1 - Math.exp(-10 * dt));
  camera.lookAt(camLook);

  renderer.render(scene, camera);
}

animate();
