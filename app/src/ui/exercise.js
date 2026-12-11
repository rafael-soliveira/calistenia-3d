import { getExercise } from '../data/exercises.js';
import { SESSIONS } from '../data/program.js';
import { icon, GROUP_ICON } from './icons.js';
import { viewerBlock, mountViewer } from './viewer-block.js';

export function renderExercise(view, params = []) {
  const ex = getExercise(params[0]);
  if (!ex) {
    view.innerHTML = `
      <div class="page-head"><div><h2>Exercício</h2><p>Não encontrado.</p></div></div>
      <a class="btn btn-primary btn-block" href="#/biblioteca">${icon('arrowLeft')} Voltar à biblioteca</a>`;
    return;
  }

  const sessionEntry = Object.values(SESSIONS).find((s) => s.exercises.includes(ex.id));

  view.innerHTML = `
    <div class="ex-layout">
    <div class="ex-viewer">
    <div class="ex-head">
      <a class="icon-btn back" href="#/biblioteca" aria-label="Voltar">${icon('arrowLeft')}</a>
      <div style="min-width:0;flex:1">
        <h2>${ex.name}</h2>
        <div class="sub">
          <span class="pill">${icon(GROUP_ICON[ex.group] || 'body')} ${ex.group}</span>
          <span class="pill">${ex.level}</span>
          <span class="pill">${ex.equipment}</span>
        </div>
      </div>
    </div>

    <div id="viewer-holder">${viewerBlock(ex)}</div>
    </div>

    <div class="ex-info">
    <div class="card" style="margin-top:14px">
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:center">
        <div>
          <div class="eyebrow">Prescrição</div>
          <div style="font-size:24px;font-weight:800;letter-spacing:-0.02em;margin-top:2px">${ex.sets} × ${ex.reps}</div>
          <div class="tiny muted">${ex.repsNote} · descanso ${formatRest(ex.rest)}</div>
        </div>
        <span class="pill accent">${ex.level}</span>
      </div>
      <div class="divider"></div>
      <p class="small muted" style="line-height:1.55">${ex.summary}</p>
    </div>

    <div class="card info-block">
      <h3>${icon('check')} Como executar</h3>
      <div class="cue-list">
        ${ex.cues
          .map(
            (c, i) => `
          <div class="cue"><span class="n">${i + 1}</span><div><strong>${c.t}.</strong> ${c.d}</div></div>`
          )
          .join('')}
      </div>
    </div>

    <div class="card info-block">
      <h3>${icon('alert')} Erros comuns</h3>
      ${ex.errors.map((e) => `<div class="err-item">${icon('x')}<div>${e}</div></div>`).join('')}
    </div>

    <div class="card info-block">
      <h3>${icon('target')} Músculos trabalhados</h3>
      <div class="muscle-tags">
        ${ex.muscles.map((m) => `<span class="muscle-tag">${m}</span>`).join('')}
      </div>
      ${sessionEntry ? `<div class="divider"></div><a class="btn btn-primary btn-block" href="#/treino/${sessionEntry.id}">${icon('play')} Treinar na ${sessionEntry.name}</a>` : ''}
    </div>

    <div class="section">
      <div class="disclaimer">
        ${icon('alert')}
        <div>Simulação 3D de referência. Ela não substitui a avaliação de um profissional de educação física, principalmente se você tem lesões ou limitações.</div>
      </div>
    </div>
    </div>
    </div>
  `;

  const holder = view.querySelector('#viewer-holder');
  const viewer = mountViewer(holder, ex);

  return () => {
    viewer?.dispose();
  };
}

function formatRest(seconds) {
  if (seconds >= 60) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return s ? `${m}min${String(s).padStart(2, '0')}` : `${m}min`;
  }
  return `${seconds}s`;
}
