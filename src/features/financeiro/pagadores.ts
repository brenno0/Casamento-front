/** `null` = o casal. Filtro vazio = todo mundo. */
export type FiltroPagador = (number | null)[];

export function passaFiltro(filtro: FiltroPagador, pagadorId: number | null): boolean {
  return filtro.length === 0 || filtro.includes(pagadorId);
}
