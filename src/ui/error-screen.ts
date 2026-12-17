import { t } from '../i18n';
import { h } from './dom';
import { icon } from './icons';

/** Tela amigável de "algo deu errado", sem perder o progresso. */
export function errorScreen(root: HTMLElement, err: unknown): void {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const message = err instanceof Error ? err.message : String(err);
  root.replaceChildren(
    h(
      'section',
      { class: 'error-screen card' },
      h('h1', {}, t('error.title')),
      h('p', {}, offline ? t('error.offline') : t('error.text')),
      h(
        'div',
        { class: 'btn-row' },
        h('button', { type: 'button', class: 'btn', onclick: () => location.reload() }, icon('retry', 18), t('error.reload')),
        h('a', { class: 'btn btn-ghost', href: '#/' }, icon('home', 18), t('error.home')),
      ),
      message ? h('details', { class: 'disclosure' }, h('summary', {}, t('error.details')), h('pre', { class: 'small' }, message)) : null,
    ),
  );
}
