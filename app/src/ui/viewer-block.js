import { ExerciseViewer } from '../three/viewer.js';
import { getClip } from '../three/clips.js';
import { icon } from './icons.js';

export function viewerBlock(exercise, opts = {}) {
  const clip = getClip(exercise.viewer.clip);
  const hasError = Boolean(clip?.error?.frames);
  return `
    <div class="viewer-wrap">
      <div class="viewer-canvas ${opts.compact ? 'compact' : ''}" data-canvas>
        <div class="hud" data-hud></div>
        <div class="viewer-hint" data-hint>Arraste para girar · belisque para zoom</div>
      </div>
      <div class="viewer-badge">
        <span class="pill accent">${icon('camera')} 3D</span>
      </div>
      <div class="viewer-toolbar">
        <button class="tool solid" data-act="play" aria-label="Pausar animação">${icon('pause')}<span>Pausar</span></button>
        <button class="tool" data-act="speed" aria-label="Velocidade">1×</button>
        <span class="sep"></span>
        <button class="tool active" data-act="cam-diag">45°</button>
        <button class="tool" data-act="cam-front">Frente</button>
        <button class="tool" data-act="cam-side">Lado</button>
        <span class="sep"></span>
        <button class="tool" data-act="error" ${hasError ? '' : 'disabled style="opacity:.4"'}>Erro</button>
        <button class="tool" data-act="highlight">Músculos</button>
        <button class="tool" data-act="replay" aria-label="Reiniciar">${icon('rotate')}</button>
      </div>
    </div>`;
}

export function mountViewer(block, exercise, opts = {}) {
  const canvas = block.querySelector('[data-canvas]');
  const hud = block.querySelector('[data-hud]');
  const hint = block.querySelector('[data-hint]');
  if (!canvas) return null;

  const clip = getClip(exercise.viewer.clip);
  const viewer = new ExerciseViewer(canvas, exercise.viewer.clip, {
    speed: opts.speed ?? 1,
    camera: 'diag'
  });

  viewer.onHud = (values) => {
    hud.innerHTML = values
      .map((v) => `<span class="hud-pill ${v.ok === undefined ? '' : v.ok ? 'ok' : 'bad'}">${v.label} <b>${v.value}</b></span>`)
      .join('');
  };

  const playBtn = block.querySelector('[data-act="play"]');
  const speedBtn = block.querySelector('[data-act="speed"]');
  const errorBtn = block.querySelector('[data-act="error"]');
  const camButtons = [...block.querySelectorAll('[data-act^="cam-"]')];

  let speed = opts.speed ?? 1;
  const speeds = [1, 0.5, 0.25];
  let speedIndex = speeds.indexOf(speed);
  if (speedIndex < 0) speedIndex = 0;

  const setPlay = (playing) => {
    viewer.setPlaying(playing);
    playBtn.innerHTML = playing ? `${icon('pause')}<span>Pausar</span>` : `${icon('play')}<span>Rodar</span>`;
    playBtn.classList.toggle('solid', playing);
  };

  playBtn.addEventListener('click', () => setPlay(!viewer.playing));

  speedBtn.addEventListener('click', () => {
    speedIndex = (speedIndex + 1) % speeds.length;
    speed = speeds[speedIndex];
    viewer.setSpeed(speed);
    speedBtn.textContent = `${speed}×`;
  });

  camButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      camButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      viewer.setCamera(btn.dataset.act.replace('cam-', ''));
    });
  });

  if (errorBtn && clip?.error?.frames) {
    errorBtn.addEventListener('click', () => {
      const on = !errorBtn.classList.contains('active');
      errorBtn.classList.toggle('active', on);
      viewer.setError(on);
    });
  }

  const highlightBtn = block.querySelector('[data-act="highlight"]');
  highlightBtn?.addEventListener('click', () => {
    const on = !highlightBtn.classList.contains('active');
    highlightBtn.classList.toggle('active', on);
    viewer.setHighlight(on ? exercise.viewer.highlight || [] : []);
  });

  block.querySelector('[data-act="replay"]')?.addEventListener('click', () => {
    viewer.replay();
    setPlay(true);
  });

  if (hint) {
    setTimeout(() => hint.classList.add('hidden'), 4500);
  }

  setPlay(true);
  return viewer;
}
