import { loadState, addLog, isSessionDone } from '../storage.js';
import { SESSIONS, sessionForDate, phaseForWeek, todayISO, weekNumber } from '../data/program.js';
import { getExercise, estimateMinutes } from '../data/exercises.js';
import { icon } from './icons.js';
import { viewerBlock, mountViewer } from './viewer-block.js';
import { toast, beep, vibrate, openModal, formatClock } from './utils.js';

export function renderWorkout(view, params = []) {
  const state = loadState();
  const today = todayISO();
  const todayInfo = sessionForDate(today, state.startDate);

  let sessionId = params[0] === 'A' || params[0] === 'B' ? params[0] : todayInfo.session || 'A';
  const session = SESSIONS[sessionId];
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params[1] || '') ? params[1] : today;
  const week = Math.min(8, Math.max(1, weekNumber(date, state.startDate)));
  const phase = phaseForWeek(week);
  const exercises = session.exercises.map(getExercise).filter(Boolean);
  const wasDone = isSessionDone(state, date, sessionId);

  const doneSets = {};
  let index = 0;
  let viewer = null;
  let restTimer = null;
  let restBar = null;
  let restRemaining = 0;
  let restTotal = 1;
  const started = Date.now();

  view.innerHTML = `
    <div class="wk-head">
      <div class="eyebrow">Semana ${week} · ${phase.name}</div>
      <h2>Sessão ${sessionId}</h2>
      <div class="sub">
        ${session.focus} · ${exercises.length} exercícios · ${estimateMinutes(session.exercises)}
        ${wasDone ? '<span class="pill ok">' + icon('check') + ' concluída</span>' : ''}
      </div>
      <div class="wk-progress"><span id="wk-bar" style="width:0%"></span></div>
    </div>

    <div class="ex-tabs" id="ex-tabs"></div>
    <div id="viewer-slot"></div>

    <div class="card" id="ex-card" style="margin-top:12px">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
        <div>
          <div class="eyebrow" id="ex-group"></div>
          <h3 id="ex-name" style="font-size:18px;margin-top:3px;letter-spacing:-0.01em"></h3>
        </div>
        <span class="pill accent" id="ex-volume"></span>
      </div>
      <div class="set-row" id="set-row"></div>
      <div class="wk-cue" id="ex-cue"></div>
      <div class="wk-actions">
        <a class="btn btn-ghost" id="details-link" href="#">Detalhes</a>
        <button class="btn btn-primary" id="next-btn">Próximo ${icon('arrowRight')}</button>
      </div>
    </div>

    <div class="section" style="margin-top:14px">
      <button class="btn btn-ghost btn-block" id="finish-now">${icon('check')} Finalizar treino</button>
    </div>

    <div class="section">
      <div class="tip-card">
        ${icon('lightning')}
        <div><strong>Aquecimento obrigatório.</strong> 3 min de polichinelos + 10 círculos de ombro + mobilidade de punho.</div>
      </div>
    </div>
  `;

  const slot = view.querySelector('#viewer-slot');
  const tabsEl = view.querySelector('#ex-tabs');
  const setRow = view.querySelector('#set-row');
  const nextBtn = view.querySelector('#next-btn');
  const bar = view.querySelector('#wk-bar');
  const details = view.querySelector('#details-link');

  const totalTarget = exercises.reduce((acc, e) => acc + e.sets, 0);

  function totalDone() {
    return Object.values(doneSets).reduce((a, b) => a + b, 0);
  }

  function renderTabs() {
    tabsEl.innerHTML = exercises
      .map((e, i) => {
        const done = (doneSets[e.id] || 0) >= e.sets;
        return `
          <button class="ex-tab ${i === index ? 'active' : ''} ${done ? 'done' : ''}" data-index="${i}">
            <div class="n">${String(i + 1).padStart(2, '0')}</div>
            <div class="nm">${e.short}</div>
          </button>`;
      })
      .join('');
    tabsEl.querySelectorAll('.ex-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        index = Number(btn.dataset.index);
        renderCurrent();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function renderSets(ex) {
    const done = doneSets[ex.id] || 0;
    let html = '';
    for (let n = 1; n <= ex.sets; n++) {
      html += `<button class="set-btn ${n <= done ? 'done' : ''}" data-set="${n}">
        ${n <= done ? icon('check') : `<span>${n}</span>`}
      </button>`;
    }
    setRow.innerHTML = html;
    setRow.querySelectorAll('.set-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const n = Number(btn.dataset.set);
        const current = doneSets[ex.id] || 0;
        if (n <= current) {
          doneSets[ex.id] = n - 1;
        } else {
          doneSets[ex.id] = n;
          startRest(ex.rest);
        }
        renderSets(ex);
        renderTabs();
        updateBar();
      });
    });
  }

  function updateBar() {
    const pct = totalTarget ? Math.min(100, (totalDone() / totalTarget) * 100) : 0;
    bar.style.width = `${pct}%`;
  }

  function renderCurrent() {
    const ex = exercises[index];
    if (!ex) return;
    renderTabs();

    view.querySelector('#ex-group').textContent = ex.group;
    view.querySelector('#ex-name').textContent = ex.name;
    view.querySelector('#ex-volume').textContent = `${ex.sets} × ${ex.reps}${ex.repsNote === 'por perna' ? '/perna' : ex.repsNote === 'segundos' ? ' s' : ''}`;
    details.href = `#/exercicio/${ex.id}`;
    view.querySelector('#ex-cue').innerHTML = `${icon('target')}<div><strong>${ex.cues[0].t}.</strong> ${ex.cues[0].d}</div>`;

    if (viewer) {
      viewer.dispose();
      viewer = null;
    }
    slot.innerHTML = viewerBlock(ex, { compact: true });
    viewer = mountViewer(slot, ex);

    renderSets(ex);

    const last = index === exercises.length - 1;
    nextBtn.innerHTML = last ? `${icon('check')} Finalizar` : `Próximo ${icon('arrowRight')}`;
    nextBtn.classList.toggle('btn-primary', true);
    updateBar();
  }

  function stopRest() {
    if (restTimer) clearInterval(restTimer);
    restTimer = null;
    if (restBar) restBar.remove();
    restBar = null;
    document.body.classList.remove('resting');
  }

  function startRest(seconds) {
    if (!seconds) return;
    stopRest();
    restRemaining = seconds;
    restTotal = seconds;
    restBar = document.createElement('div');
    restBar.className = 'rest-bar';
    restBar.innerHTML = `
      <div class="rest-ring" style="--p:1"><span>${formatClock(restRemaining)}</span></div>
      <div><strong>Descanso</strong><small>${seconds}s até a próxima série</small></div>
      <div class="rspacer"></div>
      <button class="btn btn-sm btn-ghost" data-skip>Pular</button>`;
    document.body.appendChild(restBar);
    document.body.classList.add('resting');
    restBar.querySelector('[data-skip]').addEventListener('click', stopRest);
    const ring = restBar.querySelector('.rest-ring');
    const label = ring.querySelector('span');
    restTimer = setInterval(() => {
      restRemaining -= 1;
      if (restRemaining <= 0) {
        stopRest();
        if (state.settings.sound !== false) beep(940, 0.18, 0.06);
        vibrate(140);
        toast('Descanso concluído. Próxima série!', 'ok');
        return;
      }
      label.textContent = formatClock(restRemaining);
      ring.style.setProperty('--p', String(restRemaining / restTotal));
    }, 1000);
  }

  async function finish() {
    const ok = await openModal({
      title: 'Finalizar treino?',
      body: `${totalDone()} de ${totalTarget} séries registradas. O treino será salvo no seu progresso.`,
      confirmText: 'Salvar treino'
    });
    if (!ok) return;
    stopRest();
    addLog({
      date,
      session: sessionId,
      week,
      phase: phase.name,
      items: exercises.map((e) => ({ id: e.id, sets: doneSets[e.id] || 0, target: e.sets, reps: e.reps })),
      duration: Math.round((Date.now() - started) / 1000)
    });
    if (state.settings.sound !== false) beep(660, 0.2, 0.05);
    toast('Treino salvo. Boa!', 'ok');
    location.hash = '#/programa';
  }

  nextBtn.addEventListener('click', () => {
    if (index === exercises.length - 1) {
      finish();
      return;
    }
    index += 1;
    renderCurrent();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  view.querySelector('#finish-now').addEventListener('click', finish);

  renderCurrent();

  return () => {
    stopRest();
    if (viewer) viewer.dispose();
  };
}
