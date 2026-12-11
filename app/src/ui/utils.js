let toastTimer = null;

export function toast(message, type = '') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.className = 'toast';
  }, 2600);
}

export function openModal({ title, body, confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false, hideCancel = false, onMount }) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root');
    if (!root) return resolve(false);
    root.innerHTML = `
      <div class="modal-back" role="dialog" aria-modal="true">
        <div class="modal">
          <h3>${title}</h3>
          <p>${body}</p>
          <div class="actions">
            ${hideCancel ? '' : `<button class="btn btn-ghost" data-cancel>${cancelText}</button>`}
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${confirmText}</button>
          </div>
        </div>
      </div>`;
    const back = root.querySelector('.modal-back');
    const close = (value) => {
      root.innerHTML = '';
      resolve(value);
    };
    root.querySelector('[data-cancel]')?.addEventListener('click', () => close(false));
    root.querySelector('[data-ok]').addEventListener('click', () => close(true));
    back.addEventListener('click', (e) => {
      if (e.target === back) close(false);
    });
    const onKey = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onKey);
        close(false);
      }
    };
    document.addEventListener('keydown', onKey);
    if (onMount) onMount(root);
  });
}

let audioCtx = null;

export function beep(freq = 880, duration = 0.12, volume = 0.05) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    /* audio unavailable */
  }
}

export function vibrate(pattern = 80) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* unsupported */
  }
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function shufflePick(arr, seed) {
  if (!arr.length) return null;
  return arr[Math.abs(seed) % arr.length];
}
