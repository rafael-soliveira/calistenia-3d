import './styles.css';
import { icon } from './ui/icons.js';
import { loadState, isSessionDone } from './storage.js';
import { currentWeek, weekSessionDates, weekNumber } from './data/program.js';
import { renderToday } from './ui/today.js';
import { renderProgram } from './ui/program.js';
import { renderWorkout } from './ui/workout.js';
import { renderLibrary } from './ui/library.js';
import { renderExercise } from './ui/exercise.js';
import { renderProgress } from './ui/progress.js';
import { renderSettings } from './ui/settings.js';
import { toast } from './ui/utils.js';

const app = document.getElementById('app');
app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#/">
      <span class="brand-mark">${icon('cube')}</span>
      <span>
        <h1>Calistenia 3D</h1>
        <small>Full body · 8 semanas</small>
      </span>
    </a>
    <div class="spacer"></div>
    <span class="streak" id="streak">${icon('flame')} 0/3</span>
    <a class="icon-btn" href="#/ajustes" aria-label="Ajustes">${icon('settings')}</a>
  </header>
  <main class="view" id="view"></main>
  <nav class="bottom-nav" aria-label="Navegação principal">
    <a href="#/" data-nav="today">${icon('home')}<span>Hoje</span></a>
    <a href="#/programa" data-nav="program">${icon('calendar')}<span>Programa</span></a>
    <a href="#/biblioteca" data-nav="library">${icon('library')}<span>Biblioteca</span></a>
    <a href="#/progresso" data-nav="progress">${icon('chart')}<span>Progresso</span></a>
  </nav>
`;

const view = document.getElementById('view');
let cleanup = null;

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const parts = raw
    .split('/')
    .filter(Boolean)
    .map((p) => decodeURIComponent(p));
  return { name: parts[0] || '', params: parts.slice(1) };
}

function updateNav(name) {
  const map = {
    '': 'today',
    programa: 'program',
    treino: 'today',
    biblioteca: 'library',
    exercicio: 'library',
    progresso: 'progress',
    ajustes: ''
  };
  const active = map[name] ?? '';
  document.querySelectorAll('.bottom-nav a').forEach((a) => {
    const on = a.dataset.nav === active && active !== '';
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function updateStreak() {
  const state = loadState();
  const week = currentWeek(state.startDate);
  const dates = weekSessionDates(state.startDate, week);
  const doneDates = new Set(
    dates.filter((d) => isSessionDone(state, d.date, d.session)).map((d) => d.date)
  );
  state.logs.forEach((log) => {
    if (weekNumber(log.date, state.startDate) === week) doneDates.add(log.date);
  });
  const done = Math.min(3, doneDates.size);
  const el = document.getElementById('streak');
  if (el) el.innerHTML = `${icon('flame')} ${done}/3`;
}

function renderRoute() {
  if (typeof cleanup === 'function') {
    try {
      cleanup();
    } catch {
      /* ignore cleanup errors */
    }
    cleanup = null;
  }
  view.innerHTML = '';

  const { name, params } = parseHash();
  let result;

  try {
    switch (name) {
      case 'programa':
        renderProgram(view);
        break;
      case 'treino':
        result = renderWorkout(view, params);
        break;
      case 'biblioteca':
        renderLibrary(view);
        break;
      case 'exercicio':
        result = renderExercise(view, params);
        break;
      case 'progresso':
        renderProgress(view);
        break;
      case 'ajustes':
        renderSettings(view);
        break;
      default:
        renderToday(view);
    }
  } catch (err) {
    console.error(err);
    view.innerHTML = `
      <div class="page-head"><div><h2>Ops!</h2><p>Algo deu errado ao abrir esta tela.</p></div></div>
      <a class="btn btn-primary btn-block" href="#/">${icon('home')} Voltar ao início</a>`;
    toast('Erro ao carregar a tela.', 'err');
  }

  cleanup = typeof result === 'function' ? result : null;
  document.body.dataset.route = name || 'hoje';
  updateNav(name);
  updateStreak();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', renderRoute);
renderRoute();

const state = loadState();
if (!state.profile?.name) {
  // no onboarding blocking; just keep defaults
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    // a new version took over: reload once so the page and its assets match
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !window.__reloaded) {
        window.__reloaded = true;
        location.reload();
      }
    });
  });
}

window.addEventListener('error', (e) => {
  if (e?.message?.includes('ResizeObserver')) return;
});
