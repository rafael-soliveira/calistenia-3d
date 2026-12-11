import { EXERCISES } from '../data/exercises.js';
import { icon, GROUP_ICON } from './icons.js';

const GROUPS = ['Todos', 'Empurrar', 'Puxar', 'Pernas', 'Core', 'Aquecimento'];

export function renderLibrary(view) {
  let filter = 'Todos';

  view.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Biblioteca 3D</h2>
        <p>${EXERCISES.length} exercícios · manequim articulado</p>
      </div>
      <span class="pill accent">${icon('cube')} 3D</span>
    </div>
    <div class="chip-row" id="filters">
      ${GROUPS.map((g) => `<button class="chip ${g === filter ? 'active' : ''}" data-group="${g}">${g}</button>`).join('')}
    </div>
    <div class="lib-grid" id="grid"></div>
    <div class="section">
      <div class="tip-card">
        ${icon('info')}
        <div><strong>Simulação de referência.</strong> O manequim mostra o padrão de movimento idealizado. Ajuste amplitude e carga ao seu corpo e pare se sentir dor.</div>
      </div>
    </div>
  `;

  const grid = view.querySelector('#grid');
  const filters = view.querySelector('#filters');

  function renderGrid() {
    const list = filter === 'Todos' ? EXERCISES : EXERCISES.filter((e) => e.group === filter);
    grid.innerHTML = list
      .map(
        (e) => `
        <a class="lib-card" href="#/exercicio/${e.id}">
          <span class="go">${icon('chevronRight')}</span>
          <span class="mini">${icon(GROUP_ICON[e.group] || 'body')}</span>
          <strong>${e.name}</strong>
          <div class="meta">${e.sets} × ${e.reps} · ${e.group}</div>
        </a>`
      )
      .join('');
    if (!list.length) grid.innerHTML = '<div class="empty">Nenhum exercício neste filtro.</div>';
  }

  filters.querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.group;
      filters.querySelectorAll('.chip').forEach((b) => b.classList.toggle('active', b === btn));
      renderGrid();
    });
  });

  renderGrid();
}
