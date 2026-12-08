/** Segundos → `m:ss`; sem duração conhecida, `0:00`. */
export const formatarTempo = (s: number) =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
