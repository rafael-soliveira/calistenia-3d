import { loadState, setPR, addBodyEntry, exportJSON, importJSON, updateState } from '../storage.js';
import { currentWeek, weekNumber, todayISO, formatDateShort, PROGRAM_WEEKS } from '../data/program.js';
import { icon } from './icons.js';
import { toast } from './utils.js';

export function renderProgress(view) {
  function draw() {
    const state = loadState();
    const week = currentWeek(state.startDate);
    const logs = [...state.logs].sort((a, b) => (a.date < b.date ? 1 : -1));
    const minutes = Math.round(logs.reduce((acc, l) => acc + (l.duration || 0), 0) / 60);

    const perWeek = Array.from({ length: PROGRAM_WEEKS }, (_, i) => {
      const w = i + 1;
      return logs.filter((l) => (l.week || weekNumber(l.date, state.startDate)) === w).length;
    });
    const maxCount = Math.max(3, ...perWeek);

    const bars = perWeek
      .map((count, i) => {
        const h = count ? Math.max(8, (count / maxCount) * 100) : 4;
        return `<div class="bar-col">
          <div class="bar ${count ? '' : 'empty'}" style="height:${h}%"></div>
          <small>S${i + 1}</small>
        </div>`;
      })
      .join('');

    const bodyList = [...state.body].sort((a, b) => (a.date < b.date ? 1 : -1));

    view.innerHTML = `
      <div class="page-head">
        <div>
          <h2>Progresso</h2>
          <p>Seu histórico e recordes</p>
        </div>
        <span class="pill accent">${icon('flame')} ${logs.length} treinos</span>
      </div>

      <div class="stat-grid">
        <div class="stat">
          <small>Semana</small>
          <strong>${week}</strong>
          <span>de 8</span>
        </div>
        <div class="stat">
          <small>Treinos</small>
          <strong>${logs.length}</strong>
          <span>concluídos</span>
        </div>
        <div class="stat">
          <small>Tempo</small>
          <strong>${minutes}</strong>
          <span>minutos</span>
        </div>
      </div>

      <div class="card" style="margin-top:12px">
        <div class="section-head" style="margin:0 0 6px">
          <h3>Sessões por semana</h3>
          <span class="tiny muted">meta: 3</span>
        </div>
        <div class="bars">${bars}</div>
      </div>

      <div class="card">
        <h3 style="font-size:13px;margin-bottom:4px">Recordes pessoais</h3>
        <div class="pr-row">
          <div class="pr-name">Flexão de braço<small>max reps em uma série</small></div>
          <input class="input" type="number" inputmode="numeric" min="0" max="60" placeholder="0" data-pr="pushup" value="${state.prs.pushup ?? ''}" />
        </div>
        <div class="pr-row">
          <div class="pr-name">Flexão pike<small>max reps em uma série</small></div>
          <input class="input" type="number" inputmode="numeric" min="0" max="60" placeholder="0" data-pr="pike" value="${state.prs.pike ?? ''}" />
        </div>
        <div class="pr-row">
          <div class="pr-name">Pistol squat<small>max reps por perna</small></div>
          <input class="input" type="number" inputmode="numeric" min="0" max="30" placeholder="0" data-pr="pistol" value="${state.prs.pistol ?? ''}" />
        </div>
      </div>

      <div class="card">
        <h3 style="font-size:13px;margin-bottom:10px">Peso corporal</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:7px;align-items:end">
          <div class="field" style="margin:0">
            <label>Data</label>
            <input class="input wide" type="date" id="body-date" value="${todayISO()}" />
          </div>
          <div class="field" style="margin:0">
            <label>Peso (kg)</label>
            <input class="input wide" type="number" step="0.1" inputmode="decimal" id="body-kg" placeholder="75,0" />
          </div>
          <div class="field" style="margin:0">
            <label>Cintura (cm)</label>
            <input class="input wide" type="number" step="0.1" inputmode="decimal" id="body-waist" placeholder="80" />
          </div>
          <button class="btn btn-primary" id="body-add" style="height:38px;padding:0 12px">${icon('plus')}</button>
        </div>
        <div class="divider"></div>
        ${bodyList.length
          ? bodyList
              .slice(0, 8)
              .map(
                (b) => `
            <div class="pr-row">
              <div class="pr-name">${formatDateShort(b.date)}<small>${b.kg ? b.kg + ' kg' : ''}${b.waist ? ' · ' + b.waist + ' cm' : ''}</small></div>
              <button class="icon-btn" data-del-body="${b.date}" aria-label="Remover">${icon('trash')}</button>
            </div>`
              )
              .join('')
          : '<div class="empty">Nenhum registro ainda.</div>'}
      </div>

      <div class="card">
        <h3 style="font-size:13px;margin-bottom:10px">Backup dos dados</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <button class="btn btn-ghost" id="export-btn">${icon('download')} Exportar</button>
          <button class="btn btn-ghost" id="import-btn">${icon('upload')} Importar</button>
        </div>
        <input type="file" id="import-file" accept="application/json,.json" class="sr-only" />
        <p class="tiny muted" style="margin-top:9px">Seus dados ficam só neste aparelho. Exporte um backup de vez em quando.</p>
      </div>

      <div class="section">
        <div class="tip-card">
          ${icon('chart')}
          <div><strong>Meça toda semana.</strong> Peso em jejum, cintura e fotos mensais valem mais que a balança de um dia isolado.</div>
        </div>
      </div>
    `;

    view.querySelectorAll('[data-pr]').forEach((input) => {
      input.addEventListener('change', () => {
        setPR(input.dataset.pr, input.value);
        toast('Recorde atualizado.', 'ok');
      });
    });

    view.querySelector('#body-add').addEventListener('click', () => {
      const date = view.querySelector('#body-date').value || todayISO();
      const kg = parseFloat(view.querySelector('#body-kg').value.replace(',', '.'));
      const waist = parseFloat(view.querySelector('#body-waist').value.replace(',', '.'));
      if (!kg) {
        toast('Informe o peso para salvar.', 'err');
        return;
      }
      addBodyEntry({ date, kg, waist: Number.isFinite(waist) ? waist : null });
      toast('Registro salvo.', 'ok');
      draw();
    });

    view.querySelectorAll('[data-del-body]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateState((s) => {
          s.body = s.body.filter((b) => b.date !== btn.dataset.delBody);
        });
        draw();
      });
    });

    view.querySelector('#export-btn').addEventListener('click', exportJSON);

    const fileInput = view.querySelector('#import-file');
    view.querySelector('#import-btn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        await importJSON(file);
        toast('Backup importado.', 'ok');
        draw();
      } catch (err) {
        toast(err.message || 'Falha ao importar.', 'err');
      }
    });
  }

  draw();
}
