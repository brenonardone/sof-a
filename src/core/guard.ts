/**
 * Validador mínimo, com a mesma interface do subconjunto de `zod/mini` que o app usava
 * (string, number, boolean, literal, enum, union, object, array, record, optional e checks).
 *
 * Motivo: o Zod sozinho dobrava o tamanho do carregamento inicial. A validação do progresso precisa
 * rodar logo ao abrir o app, então fica com este validador de poucas linhas. Os dados de `data/`
 * continuam validados com o Zod completo nos testes, e tests/guard.test.ts compara os dois.
 *
 * Como no Zod: objetos descartam chaves desconhecidas e os valores de saída são cópias novas.
 */
export type SafeResult<T> = { success: true; data: T } | { success: false };

/** Regra extra sobre um valor já do tipo certo (ex.: inteiro, mínimo, regex). */
export type Check<T> = (value: T) => boolean;

export interface Schema<T> {
  safeParse(input: unknown): SafeResult<T>;
  check(...checks: Check<T>[]): Schema<T>;
  /** Marca de tipo (como em Zod); não existe em tempo de execução. */
  readonly _output?: T;
}

/** Nome compatível com o código que usava `z.ZodMiniType<T>`. */
export type ZodMiniType<T> = Schema<T>;

const FAIL = { success: false } as const;

function schema<T>(parse: (input: unknown) => SafeResult<T>, checks: Check<T>[] = []): Schema<T> {
  return {
    safeParse(input) {
      const r = parse(input);
      if (!r.success) return r;
      for (const c of checks) if (!c(r.data)) return FAIL;
      return r;
    },
    check(...more) {
      return schema(parse, [...checks, ...more]);
    },
  };
}

const ok = <T>(data: T): SafeResult<T> => ({ success: true, data });
const isPlainObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export function string(): Schema<string> {
  return schema((x) => (typeof x === 'string' ? ok(x) : FAIL));
}
/** Como no Zod 4: NaN e ±Infinity não são números válidos. */
export function number(): Schema<number> {
  return schema((x) => (typeof x === 'number' && Number.isFinite(x) ? ok(x) : FAIL));
}
export function boolean(): Schema<boolean> {
  return schema((x) => (typeof x === 'boolean' ? ok(x) : FAIL));
}
export function literal<const T extends string | number | boolean>(value: T): Schema<T> {
  return schema((x) => (x === value ? ok(value) : FAIL));
}
function enumOf<const T extends readonly string[]>(values: T): Schema<T[number]> {
  return schema((x) => (typeof x === 'string' && (values as readonly string[]).includes(x) ? ok(x as T[number]) : FAIL));
}
export { enumOf as enum };
export function union<T>(options: Schema<T>[]): Schema<T> {
  return schema((x) => {
    for (const o of options) {
      const r = o.safeParse(x);
      if (r.success) return r;
    }
    return FAIL;
  });
}
export function optional<T>(inner: Schema<T>): Schema<T | undefined> {
  return schema((x) => (x === undefined ? ok(undefined) : inner.safeParse(x)));
}
export function array<T>(item: Schema<T>): Schema<T[]> {
  return schema((x) => {
    if (!Array.isArray(x)) return FAIL;
    const out: T[] = [];
    for (const v of x) {
      const r = item.safeParse(v);
      if (!r.success) return FAIL;
      out.push(r.data);
    }
    return ok(out);
  });
}
export function record<T>(_key: Schema<string>, value: Schema<T>): Schema<Record<string, T>> {
  return schema((x) => {
    if (!isPlainObject(x)) return FAIL;
    const out: Record<string, T> = {};
    for (const [k, v] of Object.entries(x)) {
      if (!_key.safeParse(k).success) return FAIL;
      const r = value.safeParse(v);
      if (!r.success) return FAIL;
      out[k] = r.data;
    }
    return ok(out);
  });
}

type Shape = Record<string, Schema<unknown>>;
type Out<S extends Shape> = { [K in keyof S as undefined extends Output<S[K]> ? never : K]: Output<S[K]> } & {
  [K in keyof S as undefined extends Output<S[K]> ? K : never]?: Output<S[K]>;
};
type Output<S> = S extends Schema<infer T> ? T : never;
type Flat<T> = { [K in keyof T]: T[K] };

export function object<S extends Shape>(shape: S): Schema<Flat<Out<S>>> {
  return schema((x) => {
    if (!isPlainObject(x)) return FAIL;
    const out: Record<string, unknown> = {};
    for (const [k, s] of Object.entries(shape)) {
      const r = s.safeParse(x[k]);
      if (!r.success) return FAIL;
      if (r.data !== undefined) out[k] = r.data;
    }
    return ok(out as Flat<Out<S>>);
  });
}

// Checks (mesmos nomes do zod/mini).
export const regex = (re: RegExp): Check<string> => (s) => re.test(s);
export const minLength = (n: number): Check<{ length: number }> => (v) => v.length >= n;
export const maxLength = (n: number): Check<{ length: number }> => (v) => v.length <= n;
export const int = (): Check<number> => (n) => Number.isInteger(n);
export const gte = (min: number): Check<number> => (n) => n >= min;
export const lte = (max: number): Check<number> => (n) => n <= max;
export const refine = <T>(fn: (v: T) => boolean): Check<T> => fn;
