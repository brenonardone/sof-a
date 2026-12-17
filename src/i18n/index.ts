import ptBR from './pt-BR';

export type Messages = typeof ptBR;
export type MessageKey = keyof Messages;

const locales: Record<string, Messages> = { 'pt-BR': ptBR };
let current: Messages = ptBR;
let currentLocale = 'pt-BR';

export function setLocale(locale: string): void {
  if (locales[locale]) {
    current = locales[locale];
    currentLocale = locale;
  }
}

export function getLocale(): string {
  return currentLocale;
}

/**
 * Traduz uma chave substituindo {parametros}. Chaves dinâmicas (ex.: temas) caem na própria chave se não existirem.
 * Plural: `{n|puzzle|puzzles}` vira a forma singular quando n = 1 e a plural nos outros casos.
 */
export function t(key: MessageKey | string, params: Record<string, string | number> = {}): string {
  const template = (current as Record<string, string>)[key] ?? key;
  return template
    .replace(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g, (_, name: string, one: string, many: string) => (Number(params[name]) === 1 ? one : many))
    .replace(/\{(\w+)\}/g, (_, name: string) => (params[name] !== undefined ? String(params[name]) : `{${name}}`));
}
