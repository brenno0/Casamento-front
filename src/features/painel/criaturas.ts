/**
 * Criaturinhas do Grafite (design-system/grafite/ds/creatures.py): cada pessoa ganha uma, escolhida pelo nome,
 * e os olhos contam o estado. Grade de 40; corpo claro sobre ladrilho grafite, olhos grafite como recortes.
 */
export const CRIATURAS = {
  Ghost: { corpo: 'M11 29V18a9 9 0 0 1 18 0v11q-1.5 2.6-3 0t-3 0t-3 0t-3 0t-3 0t-3 0z', y: 19, meio: 3, rx: 1.6, ry: 2.2 },
  Blob: { corpo: 'M9 31c0-9.5 4.6-17 11-17s11 7.5 11 17z', y: 24, meio: 3.5, rx: 1.5, ry: 1.5 },
  Drop: { corpo: 'M20 8c5.5 7 9 12 9 17a9 9 0 0 1-18 0c0-5 3.5-10 9-17z', y: 25, meio: 3.5, rx: 1.5, ry: 1.9 },
  Cat: { corpo: 'M11 31V16.5l3-7.5 5 4.2h2l5-4.2 3 7.5V31z', y: 21.5, meio: 3.5, rx: 1.5, ry: 2 },
  Cloud: { corpo: 'M12.5 29a5 5 0 0 1-.6-10 7.5 7.5 0 0 1 14.1-2.6A6.3 6.3 0 1 1 27.8 29z', y: 23, meio: 3, rx: 1.4, ry: 1.4 },
  Sprout: {
    corpo: 'M10 31a10 10 0 0 1 20 0zM20 21v-4.5M20 16.5c0-3.2 2.6-5.3 6.3-5.3 0 3.6-2.6 5.3-6.3 5.3z',
    y: 26.5,
    meio: 3.5,
    rx: 1.4,
    ry: 1.4,
  },
} as const;

export type Criatura = keyof typeof CRIATURAS;
/** open: parado; left/right: trabalhando; up: algo arrastado por cima; blink: hover; happy: pronto; sleepy: vazio; worried: erro. */
export type Humor = 'open' | 'left' | 'right' | 'up' | 'blink' | 'happy' | 'sleepy' | 'worried';
export type Tinta = 'cheio' | 'traco' | 'rubor';
export interface Olho {
  chave: string;
  d: string;
  tinta: Tinta;
}

const NOMES = Object.keys(CRIATURAS) as Criatura[];

/** Mesmo nome, mesma criatura: hash polinomial de 31 em 32 bits sem sinal, igual ao do Grafite. */
export function criaturaDe(nome: string): Criatura {
  let h = 0;
  for (let i = 0; i < nome.length; i++) h = (h * 31 + nome.charCodeAt(i)) >>> 0;
  return NOMES[h % NOMES.length] ?? 'Ghost';
}

export const humorPadrao = (criatura: Criatura): Humor => (criatura === 'Drop' ? 'happy' : 'open');

const oval = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
const arco = (cx: number, cy: number, curva: number) => `M${cx - 1.6} ${cy}q1.6 ${curva} 3.2 0`;

export function olhos(criatura: Criatura, humor: Humor): Olho[] {
  const { y, meio, rx, ry } = CRIATURAS[criatura];
  return ([['l', -1], ['r', 1]] as const).flatMap(([lado, sinal]) => {
    const cx = 20 + sinal * meio;
    if (humor === 'happy' || humor === 'sleepy') {
      const feliz = humor === 'happy';
      const olho: Olho = { chave: `olho-${lado}`, d: arco(cx, y + (feliz ? 0.6 : 0), feliz ? -2 : 1.6), tinta: 'traco' };
      return feliz ? [olho, { chave: `rubor-${lado}`, d: oval(cx + sinal * 1.6, y + 3.2, 1.3, 0.8), tinta: 'rubor' }] : [olho];
    }
    const dx = humor === 'left' ? -1.4 : humor === 'right' ? 1.4 : 0;
    const dy = humor === 'up' ? -1.2 : humor === 'worried' ? 1.2 : 0;
    const altura = humor === 'blink' ? 0.3 : humor === 'worried' ? ry * 0.75 : ry;
    const olho: Olho = { chave: `olho-${lado}`, d: oval(cx + dx, y + dy, rx, altura), tinta: 'cheio' };
    if (humor !== 'worried') return [olho];
    return [olho, { chave: `sobrancelha-${lado}`, d: `M${cx - 1.2 * sinal} ${y - 4.4}l${2.6 * sinal} 1.1`, tinta: 'traco' }];
  });
}
