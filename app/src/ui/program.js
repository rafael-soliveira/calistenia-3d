import { loadState, isSessionDone } from '../storage.js';
import {
  PHASES,
  PROGRAM_WEEKS,
  currentWeek,
  phaseForWeek,
  weekSessionDates,
  formatDateShort,
  fromISO
} from '../data/program.js';
import { icon } from './icons.js';

export function renderProgram(view) {
  const state = loadState();
  const week = currentWeek(state.startDate);
  const phase = phaseForWeek(week);

  const totalDone = state.logs.length;
  const totalSessions = PROGRAM_WEEKS * 3;

  const legend = PHASES.map(
    (p) => `
      <div class="phase-row">
        <span class="bar" style="width:${(p.end - p.start + 1) * 34}px;background:${p.color}"></span>
        <span><strong style="color:var(--text)">${p.name}</strong> · ${p.note}</span>
      </div>`
  ).join('');

  const weeks = [];
  for (let w = 1; w <= PROGRAM_WEEKS; w++) {
    const p = phaseForWeek(w);
    const dates = weekSessionDates(state.startDate, w);
    const current = w === week;
    const sessions = dates
      .map((d) => {
        const done = isSessionDone(state, d.date, d.session);
        return `
          <a class="week-session ${done ? 'done' : ''}" href="#/treino/${d.session}/${d.date}">
            <small>${d.weekday} ${formatDateShort(d.date)}</small>
            <strong>${d.session}</strong>
          </a>`;
      })
      .join('');
    weeks.push(`
      <div class="week-card ${current ? 'current' : ''} ${w === 8 ? 'deload' : ''}">
        <div class="week-card-head">
          <div class="week-num">${w}</div>
          <div style="min-width:0;flex:1">
            <strong>Semana ${w} · ${p.name}</strong>
            <small>${p.detail}</small>
          </div>
          ${current ? '<span class="pill accent">Atual</span>' : ''}
        </div>
        <div class="week-actions">${sessions}</div>
      </div>`);
  }

  view.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Programa</h2>
        <p>Full body A/B · 3× por semana · 8 semanas</p>
      </div>
      <span class="pill accent">${icon('calendar')} ${totalDone}/${totalSessions}</span>
    </div>

    <div class="card">
      <div class="section-head" style="margin:0 0 10px">
        <h3>Fases do ciclo</h3>
        <span class="tiny muted">Início ${formatDateShort(state.startDate)}</span>
      </div>
      <div class="phase-legend">${legend}</div>
      <div class="divider"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div class="eyebrow">Agora</div>
          <div style="font-size:15px;font-weight:700;margin-top:2px">Semana ${week} · ${phase.name}</div>
          <div class="tiny muted" style="margin-top:2px">${phase.note}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:26px;font-weight:800;letter-spacing:-0.03em">${Math.round((totalDone / totalSessions) * 100)}%</div>
          <div class="tiny muted">concluído</div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h3>8 semanas</h3><span class="tiny muted">toque para treinar</span></div>
      ${weeks.join('')}
    </div>

    <div class="section">
      <div class="card">
        <h3 style="font-size:13px;margin-bottom:8px">Como progredir</h3>
        <div class="cue" style="margin-bottom:7px"><span class="n">1</span><div>Comece no <strong>fundo da faixa</strong> de repetições e some +1 rep por sessão.</div></div>
        <div class="cue" style="margin-bottom:7px"><span class="n">2</span><div>Bateu o <strong>topo da faixa</strong> em todas as séries? Aumente dificuldade (mochila, colete ou variação mais difícil).</div></div>
        <div class="cue"><span class="n">3</span><div>Falhou 2 sessões seguidas antes do fundo da faixa? Tire 1 série ou regresse uma variação.</div></div>
      </div>
    </div>

    <div class="section">
      <div class="tip-card">
        ${icon('calendar')}
        <div><strong>Datas flexíveis.</strong> O ideal é treinar seg/qua/sex. Se precisar mudar o dia, treine a sessão pendente no próximo dia livre.</div>
      </div>
    </div>
  `;
}
