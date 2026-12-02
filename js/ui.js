/**
 * Shared UI utilities: toast notifications, lightweight modal, HTML escaping.
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function showToast(message, durationMs = 2600) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, durationMs);
}

export function openModal({ title, bodyHtml, actions = [] }) {
  const root = document.getElementById('modal-root');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const footerEl = document.getElementById('modal-footer');
  const closeBtn = document.getElementById('modal-close');

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHtml;
  footerEl.innerHTML = '';

  const close = () => {
    root.hidden = true;
  };

  actions.forEach((act) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn ${act.primary ? 'btn--primary' : ''}`;
    btn.textContent = act.label;
    btn.addEventListener('click', () => {
      const keepOpen = act.onClick?.(bodyEl);
      if (!keepOpen) close();
    });
    footerEl.appendChild(btn);
  });

  closeBtn.onclick = close;
  root.onclick = (e) => {
    if (e.target === root) close();
  };

  root.hidden = false;
  return { close, bodyEl };
}
