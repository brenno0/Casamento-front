import { useState, type FormEvent } from 'react';
import { formatarCentavos } from '../../lib/dinheiro';
import { BotaoSegurar } from '../painel/BotaoSegurar';
import { inputClass } from '../fornecedores/FornecedoresPage';
import type { FiltroPagador } from './pagadores';
import { useCriarPagador, useExcluirPagador, useRenomearPagador, type Contrato, type Pagador } from './useFinanceiro';

const NOME_CASAL = 'Nós';

function totaisPorPagador(contratos: Contrato[], id: number | null) {
  const parcelas = contratos.flatMap((c) => c.parcelas).filter((p) => p.pagadorId === id);
  const total = parcelas.reduce((s, p) => s + p.valorCentavos, 0);
  const pago = parcelas.filter((p) => p.status === 'pago').reduce((s, p) => s + p.valorCentavos, 0);
  return { total, pago, falta: total - pago };
}

/** Quanto cada pessoa paga; clicar filtra as parcelas dela (dá para juntar várias). */
export function QuemPaga({
  contratos,
  pagadores,
  filtro,
  onFiltro,
  onAdicionarPessoa,
}: {
  contratos: Contrato[];
  pagadores: Pagador[];
  filtro: FiltroPagador;
  onFiltro: (f: FiltroPagador) => void;
  onAdicionarPessoa: () => void;
}) {
  const pessoas: { id: number | null; nome: string }[] = [{ id: null, nome: NOME_CASAL }, ...pagadores];
  const alternar = (id: number | null) => onFiltro(filtro.includes(id) ? filtro.filter((x) => x !== id) : [...filtro, id]);

  return (
    <section aria-labelledby="quem-paga" className="cartao-painel">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="quem-paga" className="text-2xl">
          Quem paga
        </h2>
        {filtro.length > 0 && (
          <button type="button" onClick={() => onFiltro([])} className="acao-link text-sm">
            Mostrar todos
          </button>
        )}
      </div>
      <p className="mt-1 text-sm text-grafite-suave">Toque em uma ou mais pessoas para ver só as parcelas delas.</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {pessoas.map((p) => {
          const t = totaisPorPagador(contratos, p.id);
          const ativo = filtro.includes(p.id);
          return (
            <li key={p.id ?? 'casal'}>
              <button
                type="button"
                aria-pressed={ativo}
                onClick={() => alternar(p.id)}
                className={`w-full rounded-card border p-3 text-left transition-colors ${ativo ? 'border-grafite bg-nevoa' : 'border-linha hover:bg-nevoa/60'}`}
              >
                <span className="block font-medium text-grafite">{p.nome}</span>
                <span className="mt-1 block text-lg tabular-nums">{formatarCentavos(t.falta)} a pagar</span>
                <span className="block text-sm text-grafite-suave tabular-nums">
                  {formatarCentavos(t.pago)} pago de {formatarCentavos(t.total)}
                </span>
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onAdicionarPessoa}
            className="flex h-full min-h-24 w-full items-center justify-center rounded-card border border-dashed border-linha p-3 text-grafite-suave hover:bg-nevoa/60 hover:text-grafite"
          >
            + Adicionar pessoa
          </button>
        </li>
      </ul>
    </section>
  );
}

/** Aba Pessoas: quem divide as contas com o casal. */
export function Pessoas({ pagadores }: { pagadores: Pagador[] }) {
  const criar = useCriarPagador();
  const renomear = useRenomearPagador();
  const excluir = useExcluirPagador();
  const [nome, setNome] = useState('');

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!nome.trim()) return;
    criar.mutate(nome.trim(), { onSuccess: () => setNome('') });
  }

  return (
    <section aria-labelledby="pessoas" className="cartao-painel">
      <h2 id="pessoas" className="text-2xl">
        Pessoas
      </h2>
      <p className="mt-1 text-sm text-grafite-suave">
        Quem divide as contas com vocês (ex.: Pais Brenno, Pais Nayane). Depois escolham quem paga cada parcela em Contratos e parcelas.
      </p>
      <form onSubmit={onSubmit} aria-label="Cadastrar pessoa" className="mt-4 flex flex-wrap items-end gap-2">
        <label className="block">
          <span className="rotulo">Nova pessoa</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} placeholder="Pais Brenno" autoFocus className={inputClass} />
        </label>
        <button type="submit" disabled={!nome.trim() || criar.isPending} className="acao">
          Adicionar pessoa
        </button>
      </form>
      <ul className="mt-4 space-y-2">
        <li className="flex min-h-10 items-center text-grafite-suave">{NOME_CASAL} (vocês dois, sempre existe)</li>
        {pagadores.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2">
            <input
              aria-label={`Nome de ${p.nome}`}
              defaultValue={p.nome}
              maxLength={60}
              onBlur={(e) => e.target.value.trim() && e.target.value !== p.nome && renomear.mutate({ id: p.id, nome: e.target.value.trim() })}
              className={`${inputClass} max-w-xs`}
            />
            <BotaoSegurar disabled={excluir.isPending} onConfirmar={() => excluir.mutate(p.id)} className="min-h-8 px-3 text-sm">
              Excluir
            </BotaoSegurar>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-grafite-suave">Ao excluir uma pessoa, as parcelas dela voltam para {NOME_CASAL}.</p>
      {(criar.isError || renomear.isError || excluir.isError) && (
        <p role="alert" className="mt-2 text-sm text-erro">
          Não foi possível salvar a pessoa.
        </p>
      )}
    </section>
  );
}

/** Select de quem paga; vazio = o casal. */
export function SelectPagador({
  pagadores,
  valor,
  onMudar,
  rotulo,
  className = inputClass,
}: {
  pagadores: Pagador[];
  valor: number | null;
  onMudar: (id: number | null) => void;
  rotulo: string;
  className?: string;
}) {
  return (
    <select
      aria-label={rotulo}
      value={valor ?? ''}
      onChange={(e) => onMudar(e.target.value === '' ? null : Number(e.target.value))}
      className={className}
    >
      <option value="">{NOME_CASAL}</option>
      {pagadores.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nome}
        </option>
      ))}
    </select>
  );
}
