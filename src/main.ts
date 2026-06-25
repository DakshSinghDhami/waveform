import { AudioCapture, AudioData } from './audio';
import { Visualizer, VisualizerMode, createVisualizer } from './visualizers';
import './style.css';

// ─── State ─────────────────────────────────────────────────────────────────

let audioCapture: AudioCapture | null = null;
let currentMode: VisualizerMode = 'spectrum';
let visualizer: Visualizer = createVisualizer(currentMode);
let isActive = false;
let animationId: number = 0;

// ─── DOM References ────────────────────────────────────────────────────────

const heroOverlay = document.getElementById('hero-overlay')!;
const mainUI = document.getElementById('main-ui')!;
const canvas = document.getElementById('visualizer-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const startBtn = document.getElementById('start-btn')!;
const demoBtn = document.getElementById('demo-btn')!;
const micToggle = document.getElementById('mic-toggle')!;
const fullscreenBtn = document.getElementById('fullscreen-btn')!;
const modeBtns = document.querySelectorAll('.mode-btn');
const sensitivitySlider = document.getElementById('sensitivity') as HTMLInputElement;
const smoothingSlider = document.getElementById('smoothing') as HTMLInputElement;
const statusText = document.getElementById('status-text')!;
const freqDisplay = document.getElementById('freq-display')!;
const volumeDisplay = document.getElementById('volume-display')!;
const heroPerms = document.getElementById('hero-perms')!;

// ─── Secure Context Check ──────────────────────────────────────────────────

const isSecure = window.isSecureContext;
if (!isSecure) {
  heroPerms.innerHTML = '⚠️ Mic requires HTTPS. Use Demo Mode instead.';
  startBtn.setAttribute('disabled', 'true');
}

// ─── Canvas Sizing ─────────────────────────────────────────────────────────

function resizeCanvas(): void {
  const container = canvas.parentElement!;
  const dpr = window.devicePixelRatio || 1;
  const rect = container.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  ctx.scale(dpr, dpr);
  (canvas as any)._renderWidth = rect.width;
  (canvas as any)._renderHeight = rect.height;
}

window.addEventListener('resize', resizeCanvas);

// ─── Audio Data Handler ────────────────────────────────────────────────────

function onAudioData(data: AudioData): void {
  const width = (canvas as any)._renderWidth || canvas.width;
  const height = (canvas as any)._renderHeight || canvas.height;
  visualizer.render(ctx, data, width, height);
  freqDisplay.textContent = `Frequency: ${Math.round(data.peakFrequency)} Hz`;
  volumeDisplay.textContent = `Volume: ${Math.round(data.volume * 100)}%`;
}

// ─── Cleanup previous session ──────────────────────────────────────────────

function cleanupAudio(): void {
  if (audioCapture) {
    audioCapture.stop();
    audioCapture = null;
  }
  isActive = false;
}

// ─── Start / Stop ──────────────────────────────────────────────────────────

async function startCapture(): Promise<void> {
  cleanupAudio();
  try {
    audioCapture = new AudioCapture();
    const success = await audioCapture.start(onAudioData);
    if (success) {
      isActive = true;
      micToggle.classList.add('active');
      statusText.innerHTML = '● Listening';
      statusText.className = 'status-online';
      heroPerms.innerHTML = '✅ Microphone connected';
      startBtn.innerHTML = '<span class="btn-icon">🔊</span><span class="btn-text">Listening...</span>';
    } else {
      statusText.innerHTML = '● Mic Denied';
      statusText.className = 'status-offline';
      heroPerms.innerHTML = '❌ Mic access denied. Allow mic access or try Demo Mode.';
      audioCapture = null;
    }
  } catch (err) {
    console.error('Failed to start:', err);
    statusText.innerHTML = '● Error';
    statusText.className = 'status-offline';
    heroPerms.innerHTML = '❌ Could not access microphone. Try Demo Mode.';
    audioCapture = null;
  }
}

function startDemo(): void {
  cleanupAudio();
  try {
    audioCapture = new AudioCapture();
    audioCapture.startDemo(onAudioData);
    isActive = true;
    micToggle.classList.add('active');
    statusText.innerHTML = '● Demo Mode';
    statusText.className = 'status-online';
    heroPerms.innerHTML = '🎹 Synthesized audio — click to change notes';
    startBtn.innerHTML = '<span class="btn-icon">🎹</span><span class="btn-text">Demo Playing...</span>';
  } catch (err) {
    console.error('Demo failed:', err);
    heroPerms.innerHTML = '❌ Demo failed. Check browser audio support.';
  }
}

function stopCapture(): void {
  cleanupAudio();
  micToggle.classList.remove('active');
  statusText.innerHTML = '● Idle';
  statusText.className = 'status-offline';
  startBtn.innerHTML = '<span class="btn-icon">🎤</span><span class="btn-text">Start Listening</span>';
}

function toggleMic(): void {
  if (isActive) {
    stopCapture();
  } else {
    startCapture();
  }
}

// ─── Mode Switching ────────────────────────────────────────────────────────

function setMode(mode: VisualizerMode): void {
  currentMode = mode;
  visualizer = createVisualizer(mode);
  modeBtns.forEach((btn) => {
    const el = btn as HTMLButtonElement;
    el.classList.toggle('active', el.dataset.mode === mode);
  });
}

// ─── Event Listeners ───────────────────────────────────────────────────────

startBtn.addEventListener('click', () => {
  heroOverlay.classList.add('hidden');
  mainUI.classList.add('visible');
  setTimeout(resizeCanvas, 400);
  startCapture();
});

demoBtn.addEventListener('click', () => {
  heroOverlay.classList.add('hidden');
  mainUI.classList.add('visible');
  setTimeout(resizeCanvas, 400);
  startDemo();
});

micToggle.addEventListener('click', toggleMic);

modeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    setMode((btn as HTMLButtonElement).dataset.mode as VisualizerMode);
  });
});

sensitivitySlider.addEventListener('input', () => {
  // sensitivity multiplier on visualizer side
});

smoothingSlider.addEventListener('input', () => {
  if (audioCapture) {
    audioCapture.setSmoothing(parseFloat(smoothingSlider.value));
  }
});

fullscreenBtn.addEventListener('click', () => {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    document.body.requestFullscreen();
  }
});

// ─── Hero BG Particles ─────────────────────────────────────────────────────

function createHeroBgDots(): void {
  const container = document.getElementById('hero-bg-particles');
  if (!container) return;
  for (let i = 0; i < 60; i++) {
    const dot = document.createElement('div');
    dot.className = 'hero-bg-dot';
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.top = `${Math.random() * 100}%`;
    dot.style.setProperty('--duration', `${2 + Math.random() * 4}s`);
    dot.style.setProperty('--delay', `${Math.random() * 5}s`);
    dot.style.setProperty('--max-opacity', `${0.3 + Math.random() * 0.5}`);
    dot.style.width = `${1 + Math.random() * 3}px`;
    dot.style.height = dot.style.width;
    container.appendChild(dot);
  }
}

createHeroBgDots();

// ─── Init ──────────────────────────────────────────────────────────────────

setTimeout(resizeCanvas, 100);
