import { useState, type FormEvent } from 'react';
import { ApiError } from '../../lib/api';
import { centavosParaInput, formatarCentavos, parseCentavos } from '../../lib/dinheiro';
import { inputClass } from '../fornecedores/FornecedoresPage';
import { SelectPagador } from './QuemPaga';
import { useDividirParcela, type Pagador, type Parcela } from './useFinanceiro';

interface Linha {
  pagadorId: number | null;
  valor: string;
}

function repartirIgual(total: number, linhas: Linha[]): Linha[] {
  const base = Math.floor(total / linhas.length);
  return linhas.map((l, i) => ({ ...l, valor: centavosParaInput(base + (i === 0 ? total - base * linhas.length : 0)) }));
}

/** Quebra uma parcela entre pessoas (ex.: metade de cada família). */
export function DividirParcela({
  p,
  pagadores,
  outrasPendentes,
  onFechar,
}: {
  p: Parcela;
  pagadores: Pagador[];
  outrasPendentes: number;
  onFechar: () => void;
}) {
  const dividir = useDividirParcela();
  const segundo = pagadores.find((x) => x.id !== p.pagadorId)?.id ?? null;
  const [linhas, setLinhas] = useState<Linha[]>(() =>
    repartirIgual(p.valorCentavos, [
      { pagadorId: p.pagadorId, valor: '' },
      { pagadorId: segundo, valor: '' },
    ]),
  );
  const [todas, setTodas] = useState(false);
  const valores = linhas.map((l) => parseCentavos(l.valor));
  const soma = valores.reduce<number>((s, v) => s + (v ?? 0), 0);
  const valido = valores.every((v) => v !== null && v > 0) && soma === p.valorCentavos;

  const mudar = (i: number, d: Partial<Linha>) => setLinhas(linhas.map((l, j) => (j === i ? { ...l, ...d } : l)));

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!valido) return;
    const partes = linhas.map((l, i) => ({ pagadorId: l.pagadorId, valorCentavos: valores[i]! }));
    dividir.mutate({ id: p.id, partes, todasPendentes: todas }, { onSuccess: onFechar });
  }

  return (
    <form onSubmit={onSubmit} aria-label="Dividir parcela" className="mt-2 space-y-3 rounded-card bg-nevoa p-3">
      <p className="text-sm text-grafite-suave">Dividir {formatarCentavos(p.valorCentavos)} entre:</p>
      {linhas.map((l, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <SelectPagador pagadores={pagadores} valor={l.pagadorId} onMudar={(pagadorId) => mudar(i, { pagadorId })} rotulo={`Pessoa ${i + 1}`} className={`${inputClass} max-w-56`} />
          <input
            aria-label={`Valor da pessoa ${i + 1}`}
            inputMode="decimal"
            value={l.valor}
            onChange={(e) => mudar(i, { valor: e.target.value })}
            className={`${inputClass} w-32`}
          />
          {linhas.length > 2 && (
            <button type="button" onClick={() => setLinhas(linhas.filter((_, j) => j !== i))} className="acao-link text-sm text-grafite-suave">
              Remover
            </button>
          )}
        </div>
      ))}
      <div className="flex flex-wrap gap-3 text-sm">
        <button type="button" onClick={() => setLinhas(repartirIgual(p.valorCentavos, [...linhas, { pagadorId: null, valor: '' }]))} className="acao-link">
          + Pessoa
        </button>
        <button type="button" onClick={() => setLinhas(repartirIgual(p.valorCentavos, linhas))} className="acao-link">
          Dividir igualmente
        </button>
      </div>
      {soma !== p.valorCentavos && (
        <p className="text-sm text-erro">
          As partes somam {formatarCentavos(soma)}; precisam dar {formatarCentavos(p.valorCentavos)}.
        </p>
      )}
      {outrasPendentes > 0 && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} />
          Fazer o mesmo nas outras {outrasPendentes} parcelas pendentes deste contrato (mesma proporção)
        </label>
      )}
      {dividir.isError && (
        <p role="alert" className="text-sm text-erro">
          {dividir.error instanceof ApiError ? dividir.error.message : 'Não foi possível dividir a parcela.'}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={!valido || dividir.isPending} className="acao">
          Dividir
        </button>
        <button type="button" onClick={onFechar} className="acao-discreta">
          Cancelar
        </button>
      </div>
    </form>
  );
}
