import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  createStudioMaterials,
  createChessboard,
  createAtmosphere,
  createCinematicLights,
} from './environment.js';
import { createCharacters, CHARACTER_META } from './characters.js';
import { SarvamSpeechPipeline, VOICE_PROFILES } from './speech.js';

const LOOP_DURATION = 6.0;
const TARGET_FPS = 24;
const FRAME_INTERVAL = 1 / TARGET_FPS;

// DOM Refs
const topBar = document.getElementById('topBar');
const bottomDock = document.getElementById('bottomDock');
const cinemaFrame = document.getElementById('cinemaFrame');
const canvas = document.getElementById('sceneCanvas');
const btnRestoreHud = document.getElementById('btnRestoreHud');
const btnToggleHud = document.getElementById('btnToggleHud');
const btnGuide = document.getElementById('btnGuide');
const btnCloseGuide = document.getElementById('btnCloseGuide');
const guideModal = document.getElementById('guideModal');
const btnRatio169 = document.getElementById('btnRatio169');
const btnRatio916 = document.getElementById('btnRatio916');
const btnExport = document.getElementById('btnExport');
const recBadge = document.getElementById('recBadge');
const recText = document.getElementById('recText');
const speakingPill = document.getElementById('speakingPill');
const loopFill = document.getElementById('loopFill');
const loopTime = document.getElementById('loopTime');
const charTrait = document.getElementById('charTrait');
const charName = document.getElementById('charName');
const charDesc = document.getElementById('charDesc');
const charButtons = document.querySelectorAll('.char-btn');

const btnMic = document.getElementById('btnMic');
const btnMicLabel = document.getElementById('btnMicLabel');
const btnSpeak = document.getElementById('btnSpeak');
const voicePromptForm = document.getElementById('voicePromptForm');
const voicePromptInput = document.getElementById('voicePromptInput');
const speechStatus = document.getElementById('speechStatus');
const captionStrip = document.getElementById('captionStrip');
const captionLabel = document.getElementById('captionLabel');
const captionText = document.getElementById('captionText');

// Scene & Fog
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03080b);
scene.fog = new THREE.FogExp2(0x040b0f, 0.115);

// 35mm equivalent eye-level camera
const camera = new THREE.PerspectiveCamera(37.8, 16 / 9, 0.1, 60);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

// Environment & Cast
const materials = createStudioMaterials();
const board = createChessboard(materials);
scene.add(board);

const lights = createCinematicLights(scene);
const atmosphere = createAtmosphere(scene);
const characters = createCharacters(materials);

const stageAnchor = new THREE.Group();
scene.add(stageAnchor);

let activeKey = 'king';
let activeRatio = window.innerWidth < window.innerHeight ? '9:16' : '16:9';
let isSpeaking = false;

// Initialize Post-Processing once to avoid GPU memory leaks on resize
let composer = null;
let bokehPass = null;
try {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bokehPass = new BokehPass(scene, camera, {
    focus: 4.5,
    aperture: 0.00018,
    maxblur: 0.005,
  });
  composer.addPass(bokehPass);
  composer.addPass(new OutputPass());
} catch {
  composer = null;
}

function selectCharacter(key) {
  if (!characters[key]) return;
  activeKey = key;

  while (stageAnchor.children.length > 0) {
    stageAnchor.remove(stageAnchor.children[0]);
  }
  stageAnchor.add(characters[key].mesh);

  const meta = CHARACTER_META[key];
  charTrait.textContent = meta.trait;
  charName.textContent = meta.name;
  charDesc.textContent = meta.desc;

  charButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.char === key);
  });
}

function setAspectRatio(ratio) {
  activeRatio = ratio;
  cinemaFrame.classList.toggle('ratio-16-9', ratio === '16:9');
  cinemaFrame.classList.toggle('ratio-9-16', ratio === '9:16');
  btnRatio169.classList.toggle('active', ratio === '16:9');
  btnRatio916.classList.toggle('active', ratio === '9:16');

  requestAnimationFrame(resizeViewport);
  setTimeout(resizeViewport, 280);
}

function resizeViewport() {
  const rect = cinemaFrame.getBoundingClientRect();
  const w = Math.max(320, Math.floor(rect.width));
  const h = Math.max(320, Math.floor(rect.height));

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);

  camera.aspect = w / h;
  camera.fov = activeRatio === '9:16' ? 46 : 37.8;
  camera.updateProjectionMatrix();

  if (composer) {
    composer.setSize(w, h);
  }
}

// Sarvam AI Speech Pipeline
const speech = new SarvamSpeechPipeline({
  onStatus(msg) {
    speechStatus.textContent = msg;
    btnMic.classList.toggle('recording', speech.isRecordingMic);
    btnMicLabel.textContent = speech.isRecordingMic ? 'Stop & Send' : 'Speak (STT)';
  },
  onTranscript(text) {
    captionStrip.classList.remove('hidden');
    captionLabel.textContent = 'You (STT):';
    captionText.textContent = text;
  },
  onReply(text) {
    captionStrip.classList.remove('hidden');
    captionLabel.textContent = `${CHARACTER_META[activeKey].name} (TTS):`;
    captionText.textContent = text;
  },
  onSpeakingChange(speaking) {
    isSpeaking = speaking;
    speakingPill.classList.toggle('hidden', !speaking);
  },
  onCommand(cmd) {
    if (cmd.type === 'select') selectCharacter(cmd.value);
    if (cmd.type === 'ratio') setAspectRatio(cmd.value);
    if (cmd.type === 'export') exportSeamlessLoop();
  },
});

// 24fps Animation Loop
const cameraShake = new THREE.Vector3();
let loopElapsed = 0;
let lastRealTime = performance.now();
let accumulator = 0;
let isRecordingVideo = false;

function renderAtLoopTime(tNorm) {
  lights.reset();
  board.position.set(0, 0, 0);
  cameraShake.set(0, 0, 0);

  characters[activeKey].update(tNorm, { board, lights, cameraShake });
  atmosphere.update(tNorm);

  // Subtle emissive pulse while speaking via Sarvam TTS
  if (isSpeaking) {
    const voicePulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.018);
    lights.amberRim.intensity += voicePulse * 14;
    lights.rimLight.intensity += voicePulse * 16;
  }

  // Camera: slow 15-degree oscillating orbit + slight handheld drift
  const orbitRad = THREE.MathUtils.degToRad(7.5 * Math.sin(tNorm * Math.PI * 2));
  const radius = activeRatio === '9:16' ? 5.15 : 4.55;
  const eyeY = activeRatio === '9:16' ? 1.48 : 1.38;

  const driftX = Math.sin(tNorm * Math.PI * 4) * 0.024 + Math.cos(tNorm * Math.PI * 2) * 0.015;
  const driftY = Math.cos(tNorm * Math.PI * 6) * 0.016;

  camera.position.set(
    Math.sin(orbitRad) * radius + driftX + cameraShake.x,
    eyeY + driftY + cameraShake.y,
    Math.cos(orbitRad) * radius + cameraShake.z
  );
  camera.lookAt(0, 1.18, 0.1);

  if (bokehPass?.uniforms?.focus) {
    bokehPass.uniforms.focus.value = radius;
  }

  if (composer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - lastRealTime) / 1000, 0.1);
  lastRealTime = now;
  accumulator += dt;

  if (accumulator < FRAME_INTERVAL) return;
  while (accumulator >= FRAME_INTERVAL) {
    accumulator -= FRAME_INTERVAL;
    loopElapsed = (loopElapsed + FRAME_INTERVAL) % LOOP_DURATION;
  }

  const tNorm = loopElapsed / LOOP_DURATION;
  renderAtLoopTime(tNorm);

  loopFill.style.width = `${(tNorm * 100).toFixed(1)}%`;
  loopTime.textContent = `${loopElapsed.toFixed(2)}s / 6.00s · 24fps`;

  if (isRecordingVideo) {
    recText.textContent = `REC ${loopElapsed.toFixed(1)} / 6.0s`;
  }
}

async function exportSeamlessLoop() {
  if (isRecordingVideo) return;
  if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    speechStatus.textContent = 'WebM capture unsupported in this browser.';
    return;
  }

  isRecordingVideo = true;
  btnExport.disabled = true;
  recBadge.classList.remove('hidden');

  loopElapsed = 0;
  accumulator = 0;
  renderAtLoopTime(0);

  const stream = canvas.captureStream(TARGET_FPS);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 8_000_000,
  });

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const ratioLabel = activeRatio === '16:9' ? '16x9-laptop' : '9x16-mobile';
    a.href = url;
    a.download = `chess-${activeKey}-${ratioLabel}-24fps.webm`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    isRecordingVideo = false;
    btnExport.disabled = false;
    recBadge.classList.add('hidden');
  };

  recorder.start();
  setTimeout(() => {
    if (recorder.state === 'recording') recorder.stop();
  }, LOOP_DURATION * 1000 + 80);
}

// UI Events
charButtons.forEach((btn) => {
  btn.addEventListener('click', () => selectCharacter(btn.dataset.char));
});

btnRatio169.addEventListener('click', () => setAspectRatio('16:9'));
btnRatio916.addEventListener('click', () => setAspectRatio('9:16'));
btnExport.addEventListener('click', exportSeamlessLoop);

btnMic.addEventListener('click', () => speech.toggleMic(activeKey));
btnSpeak.addEventListener('click', () => {
  speech.speak(VOICE_PROFILES[activeKey].monologue, activeKey);
});

voicePromptForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = voicePromptInput.value.trim();
  if (!text) return;
  voicePromptInput.value = '';
  await speech.handleTextInput(text, activeKey);
});

function toggleHud(forceShow) {
  const hide = forceShow !== undefined ? !forceShow : !topBar.classList.contains('hidden');
  topBar.classList.toggle('hidden', hide);
  bottomDock.classList.toggle('hidden', hide);
  btnRestoreHud.classList.toggle('hidden', !hide);
  requestAnimationFrame(resizeViewport);
}

btnToggleHud.addEventListener('click', () => toggleHud(false));
btnRestoreHud.addEventListener('click', () => toggleHud(true));

function toggleGuide(forceShow) {
  const show = forceShow !== undefined ? forceShow : guideModal.classList.contains('hidden');
  guideModal.classList.toggle('hidden', !show);
}

btnGuide.addEventListener('click', () => toggleGuide(true));
btnCloseGuide.addEventListener('click', () => toggleGuide(false));
guideModal.addEventListener('click', (e) => {
  if (e.target === guideModal) toggleGuide(false);
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleGuide(false);
  if (document.activeElement === voicePromptInput) return;
  if (e.key.toLowerCase() === 'g') toggleGuide();
  if (e.key.toLowerCase() === 'h') toggleHud();
  if (e.key.toLowerCase() === 'r') setAspectRatio(activeRatio === '16:9' ? '9:16' : '16:9');
  const keys = ['king', 'queen', 'bishop', 'knight', 'rook', 'pawn'];
  const idx = Number(e.key) - 1;
  if (idx >= 0 && idx < keys.length) selectCharacter(keys[idx]);
});

window.addEventListener('resize', resizeViewport);

// Start
selectCharacter('king');
setAspectRatio(activeRatio);
requestAnimationFrame(tick);
