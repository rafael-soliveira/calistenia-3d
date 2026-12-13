import { loadState, isSessionDone } from '../storage.js';
import {
  sessionForDate,
  weekSessionDates,
  phaseForWeek,
  currentWeek,
  SESSIONS,
  todayISO,
  formatDateLong,
  fromISO,
  toISO
} from '../data/program.js';
import { EXERCISES, estimateMinutes } from '../data/exercises.js';
import { icon } from './icons.js';

const TIPS = [
  'A técnica vem antes da carga. Se a execução quebrar, reduza a dificuldade.',
  'Deixe 1–2 repetições na reserva nas séries. A última pode ir a RIR 0–1.',
  'Progrida adicionando reps antes de adicionar peso. Só depois use mochila ou colete.',
  'Durma 7–9 h: é durante o sono que a hipertrofia acontece.',
  'Proteína em todas as refeições: 1,6–2,2 g por kg de peso corporal.',
  'Se o ombro doer nas flexões, reduza a amplitude e mantenha os cotovelos a ~45° do tronco.',
  'Anote as reps de cada série. Sem registro não existe progressão.',
  'Pausa de 2–3 min nos compostos pesados faz diferença na força.'
];

function findNextSession(startDate, fromDate) {
  const d = fromISO(fromDate);
  for (let i = 1; i <= 10; i++) {
    const nd = new Date(d);
    nd.setDate(d.getDate() + i);
    const iso = toISO(nd);
    const s = sessionForDate(iso, startDate);
    if (s.isTrainingDay) return { date: iso, week: s.week, session: s.session };
  }
  return null;
}

function dayOfYear(dateISO) {
  const d = fromISO(dateISO);
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d - start) / 86400000);
}

export function renderToday(view) {
  const state = loadState();
  const today = todayISO();
  const info = sessionForDate(today, state.startDate);
  const phase = phaseForWeek(info.week);
  const week = currentWeek(state.startDate);
  const weekDates = weekSessionDates(state.startDate, week);
  const doneWeek = weekDates.filter((d) => isSessionDone(state, d.date, d.session)).length;
  const training = info.isTrainingDay && info.session && !info.finished;
  const doneToday = training ? isSessionDone(state, today, info.session) : false;
  const session = training ? SESSIONS[info.session] : null;
  const totalEx = session ? session.exercises.length : 0;
  const next = !training ? findNextSession(state.startDate, today) : null;
  const tip = TIPS[dayOfYear(today) % TIPS.length];

  let hero = '';
  if (info.finished) {
    hero = `
      <div class="hero">
        <div class="hero-top">
          <div class="hero-letter">${icon('check')}</div>
          <span class="pill accent">Ciclo concluído</span>
        </div>
        <h2>8 semanas completas</h2>
        <p>Você fechou o ciclo. Recomece com as progressões que conquistou e ajuste o volume.</p>
        <a class="btn btn-primary btn-block" href="#/ajustes">${icon('rotate')} Reiniciar ciclo</a>
      </div>`;
  } else if (training) {
    hero = `
      <div class="hero">
        <div class="hero-top">
          <div class="hero-letter">${info.session}</div>
          <span class="pill accent">Semana ${info.week} · ${phase.name}</span>
        </div>
        <h2>${session.focus}</h2>
        <p>${totalEx} exercícios · ${estimateMinutes(session.exercises)} · RIR 1–2</p>
        <div class="hero-meta">
          <span class="pill">${icon('target')} ${phase.note}</span>
          ${doneToday ? `<span class="pill ok">${icon('check')} Sessão concluída</span>` : ''}
        </div>
        <a class="btn ${doneToday ? 'btn-ghost' : 'btn-primary'} btn-block" href="#/treino/${info.session}">
          ${doneToday ? 'Refazer treino' : 'Iniciar treino'} ${icon('arrowRight')}
        </a>
      </div>`;
  } else {
    hero = `
      <div class="hero">
        <div class="hero-top">
          <div class="hero-letter">${icon('clock')}</div>
          <span class="pill accent">Semana ${info.week} · ${phase.name}</span>
        </div>
        <h2>Dia de recuperação</h2>
        <p>Hoje o plano é descanso ativo. Caminhe, alongue e prepare o corpo para a próxima sessão.</p>
        <div class="hero-meta">
          ${next ? `<span class="pill">${icon('calendar')} ${'Próximo: ' + next.session}</span><span class="pill">${new Date(next.date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}</span>` : ''}
        </div>
        <a class="btn btn-ghost btn-block" href="#/programa">${icon('calendar')} Ver programa completo</a>
      </div>`;
  }

  const weekStrip = weekDates
    .map((d, i) => {
      const done = isSessionDone(state, d.date, d.session);
      const isToday = d.date === today;
      return `
        <div class="week-day ${done ? 'done' : ''} ${isToday ? 'today' : ''}">
          <span class="check">${icon('check')}</span>
          <small>${d.weekday}</small>
          <strong>${d.session}</strong>
          <a href="#/treino/${d.session}/${d.date}" aria-label="Treino ${d.session} de ${d.weekday}"></a>
        </div>`;
    })
    .join('');

  view.innerHTML = `
    <div class="date-line"><span class="dot"></span>${formatDateLong(today)}</div>
    ${hero}

    <div class="section">
      <div class="section-head">
        <h3>Esta semana</h3>
        <a href="#/programa">Programa ${icon('chevronRight')}</a>
      </div>
      <div class="week-strip">${weekStrip}</div>
      <p class="tiny muted" style="margin:9px 2px 0">${doneWeek}/3 sessões concluídas · Fase ${phase.name.toLowerCase()}</p>
    </div>

    <div class="section">
      <div class="section-head"><h3>Atalhos</h3></div>
      <div class="quick-grid">
        <a class="quick-card" href="#/biblioteca">
          <span class="q-icon">${icon('library')}</span>
          <strong>Biblioteca 3D</strong>
          <small>${EXERCISES.length} exercícios com animação e ângulos</small>
        </a>
        <a class="quick-card" href="#/programa">
          <span class="q-icon">${icon('calendar')}</span>
          <strong>Programa</strong>
          <small>8 semanas · Full body A/B</small>
        </a>
        <a class="quick-card" href="#/progresso">
          <span class="q-icon">${icon('chart')}</span>
          <strong>Progresso</strong>
          <small>PRs, volume e peso corporal</small>
        </a>
        <a class="quick-card" href="#/ajustes">
          <span class="q-icon">${icon('settings')}</span>
          <strong>Ajustes</strong>
          <small>Início do ciclo e dados</small>
        </a>
      </div>
    </div>

    <div class="section">
      <div class="tip-card">
        ${icon('lightning')}
        <div><strong>Dica de execução.</strong> ${tip}</div>
      </div>
    </div>
  `;
}
