import { t } from '../i18n';
import { h } from './dom';
import { icon } from './icons';

/** Diálogo modal acessível (<dialog> nativo: foco preso, Esc fecha, foco volta ao botão de origem). */
export function openDialog(title: string, body: Node, onClose?: () => void): HTMLDialogElement {
  const opener = document.activeElement as HTMLElement | null;
  const id = `dlg-${Math.random().toString(36).slice(2)}`;
  const dlg = h(
    'dialog',
    { 'aria-labelledby': id },
    h(
      'div',
      { class: 'dialog-head' },
      h('h2', { id }, title),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('common.close'), onclick: () => dlg.close() }, icon('close')),
    ),
    h('div', { class: 'dialog-body' }, body),
  );
  dlg.addEventListener('close', () => {
    dlg.remove();
    onClose?.();
    opener?.focus();
  });
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}
