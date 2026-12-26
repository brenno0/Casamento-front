import { useState } from 'react';
import { formatarCentavos } from '../../lib/dinheiro';

const L = 600;
const A = 130;
const M = { topo: 18, base: 22, esq: 8, dir: 8 };
const mesCurto = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: '2-digit' });

function rotuloMes(hoje: Date, k: number): string {
  return mesCurto.format(new Date(hoje.getFullYear(), hoje.getMonth() + k, 1)).replace('.', '');
}

/** Saldo projetado mês a mês (uma série) com a linha da meta tracejada. */
export function GraficoSaldo({ saldos, meta, hoje, titulo }: { saldos: number[]; meta: number; hoje: Date; titulo: string }) {
  const [foco, setFoco] = useState<number | null>(null);
  // Linha (sem área) com a escala perto dos valores: começando do zero a curva some.
  const maior = Math.max(meta, ...saldos);
  const menor = Math.min(meta, ...saldos);
  const folga = Math.max((maior - menor) * 0.15, maior * 0.02);
  const [piso, topo] = [Math.max(0, menor - folga), maior + folga];
  const passo = (L - M.esq - M.dir) / Math.max(1, saldos.length - 1);
  const x = (k: number) => M.esq + k * passo;
  const y = (v: number) => M.topo + (1 - (v - piso) / (topo - piso)) * (A - M.topo - M.base);
  const linha = saldos.map((v, k) => `${k === 0 ? 'M' : 'L'}${x(k)},${y(v)}`).join('');
  const ultimo = saldos.length - 1;

  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={titulo} className="w-full overflow-visible" onMouseLeave={() => setFoco(null)}>
        <line x1={M.esq} x2={L - M.dir} y1={y(meta)} y2={y(meta)} strokeDasharray="4 4" className="stroke-grafite-suave" strokeWidth={1} />
        <text x={L - M.dir} y={y(meta) - 6} textAnchor="end" className="fill-grafite-suave text-[10px]">
          Meta {formatarCentavos(meta)}
        </text>
        <path d={linha} fill="none" className="stroke-grafite" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <text x={x(0)} y={A - 6} className="fill-grafite-suave text-[10px]">
          {rotuloMes(hoje, 0)} · {formatarCentavos(Math.round(saldos[0] ?? 0))}
        </text>
        <text x={x(ultimo)} y={A - 6} textAnchor="end" className="fill-grafite-suave text-[10px]">
          {rotuloMes(hoje, ultimo)}
        </text>
        {foco !== null && (
          <g>
            <line x1={x(foco)} x2={x(foco)} y1={M.topo} y2={A - M.base} className="stroke-grafite/30" strokeWidth={1} />
            <circle cx={x(foco)} cy={y(saldos[foco] ?? 0)} r={4} strokeWidth={2} className="fill-grafite stroke-white" />
          </g>
        )}
        {saldos.map((_, k) => (
          <rect key={k} x={x(k) - passo / 2} y={0} width={passo} height={A} fill="transparent" onMouseEnter={() => setFoco(k)} />
        ))}
      </svg>
      <p aria-live="polite" className="h-5 text-sm text-grafite-suave">
        {foco !== null && `${rotuloMes(hoje, foco)}: ${formatarCentavos(Math.round(saldos[foco] ?? 0))}`}
      </p>
      <details className="text-sm">
        <summary className="cursor-pointer text-grafite-suave">Ver mês a mês</summary>
        <table className="mt-2 w-full max-w-xs">
          <tbody>
            {saldos.map((v, k) => (
              <tr key={k} className="border-b border-grafite/10">
                <td className="py-1">{rotuloMes(hoje, k)}</td>
                <td className="py-1 text-right tabular-nums">{formatarCentavos(Math.round(v))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
