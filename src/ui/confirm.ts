import { t } from '../i18n';
import { h } from './dom';
import { openDialog } from './dialog';

/**
 * Confirmação acessível para ações destrutivas. Resolve `true` só se a pessoa confirmar.
 * O botão seguro (Cancelar) recebe o foco inicial.
 */
export function confirmAction(opts: { title: string; message: string | Node; confirm: string; danger?: boolean }): Promise<boolean> {
  return new Promise((resolve) => {
    let answered = false;
    const done = (ok: boolean) => {
      if (answered) return;
      answered = true;
      resolve(ok);
      dlg.close();
    };
    const cancelBtn = h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => done(false) }, t('board.cancel'));
    const body = h(
      'div',
      { class: 'confirm' },
      typeof opts.message === 'string' ? h('p', {}, opts.message) : opts.message,
      h('div', { class: 'btn-row' }, cancelBtn, h('button', { type: 'button', class: opts.danger ? 'btn btn-danger' : 'btn', onclick: () => done(true) }, opts.confirm)),
    );
    const dlg = openDialog(opts.title, body, () => {
      if (!answered) {
        answered = true;
        resolve(false);
      }
    });
    cancelBtn.focus();
  });
}
