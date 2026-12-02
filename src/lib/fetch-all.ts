/**
 * Supabase devuelve como máximo 1.000 filas por consulta. Para tablas que ya pasan ese número
 * (products tiene más de 1.200), se piden de a páginas hasta traer todas.
 * `make` arma la consulta desde cero en cada página; tiene que llevar un orden estable (por ejemplo, terminar en `id`).
 */
type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;
type Ranged<T> = { range: (from: number, to: number) => Page<T> };

export async function fetchAll<T>(make: () => Ranged<T>, size = 1000): Promise<{ data: T[]; error: { message: string } | null }> {
  const out: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await make().range(from, from + size - 1);
    if (error) return { data: out, error };
    out.push(...(data ?? []));
    if (!data || data.length < size) return { data: out, error: null };
  }
}
