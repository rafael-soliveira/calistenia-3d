import { loadState, saveState, resetCycle, wipeAll } from '../storage.js';
import { currentWeek, phaseForWeek, formatDateShort, mondayOf } from '../data/program.js';
import { icon } from './icons.js';
import { toast, openModal } from './utils.js';

export function renderSettings(view) {
  function draw() {
    const state = loadState();
    const week = currentWeek(state.startDate);
    const phase = phaseForWeek(week);

    view.innerHTML = `
      <div class="page-head">
        <div>
          <h2>Ajustes</h2>
          <p>Ciclo, dados e preferências</p>
        </div>
        <span class="pill accent">${icon('settings')} v1.0</span>
      </div>

      <div class="card">
        <div class="field">
          <label>Seu nome</label>
          <input class="input wide" id="name" placeholder="Como quer ser chamado?" value="${state.profile?.name || ''}" maxlength="30" />
        </div>
        <div class="field" style="margin-bottom:0">
          <label>Início do ciclo</label>
          <input class="input wide" id="start-date" type="date" value="${state.startDate}" />
          <span class="tiny muted">Ciclo atual: semana ${week} · ${phase.name} · início ${formatDateShort(state.startDate)}</span>
        </div>
      </div>

      <div class="card">
        <div class="section-head" style="margin:0 0 8px"><h3>Preferências</h3></div>
        <div class="field" style="margin-bottom:0">
          <label>Som do timer de descanso</label>
          <button class="chip ${state.settings.sound !== false ? 'active' : ''}" id="sound-toggle" style="width:fit-content">
            ${state.settings.sound !== false ? icon('volume') + ' Ligado' : icon('mute') + ' Desligado'}
          </button>
        </div>
      </div>

      <div class="card">
        <div class="section-head" style="margin:0 0 10px"><h3>Ciclo</h3></div>
        <p class="small muted" style="margin-bottom:12px">Reiniciar o ciclo apaga os treinos registrados e volta para a semana 1. Seus recordes e pesos corporais são mantidos.</p>
        <button class="btn btn-ghost btn-block" id="reset-cycle">${icon('rotate')} Reiniciar ciclo de 8 semanas</button>
      </div>

      <div class="card">
        <div class="section-head" style="margin:0 0 10px"><h3>Dados</h3></div>
        <p class="small muted" style="margin-bottom:12px">Apagar tudo remove treinos, recordes, pesos corporais e preferências deste aparelho. Não dá para desfazer.</p>
        <button class="btn btn-danger btn-block" id="wipe">${icon('trash')} Apagar todos os dados</button>
      </div>

      <div class="card">
        <div class="section-head" style="margin:0 0 8px"><h3>Sobre</h3></div>
        <div class="credits">
          <p><strong>Calistenia 3D</strong> — programa full body A/B de 8 semanas para hipertrofia, feito em casa só com o peso do corpo (uma cadeira ou sofá firme).</p>
          <p style="margin-top:8px">Manequim articulado e animações construídos em código com <strong>Three.js</strong> (MIT). Simulação de referência de movimento.</p>
          <p style="margin-top:8px">Dados salvos apenas neste aparelho (localStorage). Funciona offline após a primeira visita.</p>
          <p style="margin-top:8px">Instale no celular: abra o menu do navegador e escolha <strong>"Adicionar à tela inicial"</strong>.</p>
        </div>
      </div>

      <div class="section">
        <div class="disclaimer">
          ${icon('alert')}
          <div>Este app é educacional. Não substitui acompanhamento de profissional de educação física ou médico. Interrompa qualquer exercício que cause dor.</div>
        </div>
      </div>
    `;

    view.querySelector('#name').addEventListener('change', (e) => {
      state.profile.name = e.target.value.trim();
      saveState(state);
      toast('Nome salvo.', 'ok');
    });

    view.querySelector('#start-date').addEventListener('change', (e) => {
      if (!e.target.value) return;
      state.startDate = mondayOf(e.target.value);
      saveState(state);
      toast('Início do ciclo atualizado.', 'ok');
      draw();
    });

    view.querySelector('#sound-toggle').addEventListener('click', () => {
      state.settings.sound = state.settings.sound === false;
      saveState(state);
      draw();
    });

    view.querySelector('#reset-cycle').addEventListener('click', async () => {
      const ok = await openModal({
        title: 'Reiniciar o ciclo?',
        body: 'Os treinos registrados serão apagados e você volta para a semana 1. Recordes e pesos corporais continuam salvos.',
        confirmText: 'Reiniciar',
        danger: true
      });
      if (!ok) return;
      resetCycle();
      toast('Ciclo reiniciado.', 'ok');
      location.hash = '#/';
    });

    view.querySelector('#wipe').addEventListener('click', async () => {
      const ok = await openModal({
        title: 'Apagar todos os dados?',
        body: 'Treinos, recordes, pesos e preferências serão removidos deste aparelho. Essa ação não pode ser desfeita.',
        confirmText: 'Apagar tudo',
        danger: true
      });
      if (!ok) return;
      wipeAll();
      toast('Dados apagados.', 'ok');
      location.hash = '#/';
    });
  }

  draw();
}
