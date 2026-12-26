import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { FileUpload } from '../../components/FileUpload';
import { ApiError } from '../../lib/api';
import { formatDataCurta } from '../../lib/date';
import { centavosParaInput, formatarCentavos, parseCentavos } from '../../lib/dinheiro';
import { urlArquivo } from '../../lib/upload';
import { inputClass } from '../fornecedores/FornecedoresPage';
import { useFornecedores } from '../fornecedores/useFornecedores';
import {
  useAtualizarCategoria,
  useAtualizarContrato,
  useEditarParcela,
  useCategorias,
  useContratos,
  useCriarCategoria,
  useCriarContrato,
  useDashboard,
  useDesfazerPagamento,
  useExcluirCategoria,
  useExcluirContrato,
  useExcluirParcela,
  useGerarParcelas,
  usePagadores,
  usePagarParcela,
  situacaoContrato,
  SITUACOES,
  type Situacao,
  type Categoria,
  type Contrato,
  type Dashboard,
  type Parcela,
  type ParcelaResumo,
} from './useFinanceiro';
import { Esqueleto } from '../painel/Esqueleto';
import { passaFiltro, type FiltroPagador } from './pagadores';
import { DividirParcela } from './DividirParcela';
import { Pessoas, QuemPaga, SelectPagador } from './QuemPaga';
import { Reservas } from './Reservas';
import { Vazio } from '../painel/Vazio';

type Aba = 'resumo' | 'categorias' | 'contratos' | 'pessoas';

export function FinanceiroPage() {
  const [aba, setAba] = useState<Aba>('resumo');
  return (
    <section>
      <h1 className="text-4xl">Financeiro</h1>
      <div role="tablist" aria-label="Seções do financeiro" className="abas mt-6">
        {(
          [
            ['resumo', 'Resumo'],
            ['categorias', 'Categorias'],
            ['contratos', 'Contratos e parcelas'],
            ['pessoas', 'Pessoas'],
          ] as const
        ).map(([valor, label]) => (
          <button
            key={valor}
            role="tab"
            type="button"
            aria-selected={aba === valor}
            onClick={() => setAba(valor)}
            className="aba"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {aba === 'resumo' && <Resumo />}
        {aba === 'categorias' && <Categorias />}
        {aba === 'contratos' && <Contratos onAdicionarPessoa={() => setAba('pessoas')} />}
        {aba === 'pessoas' && <AbaPessoas />}
      </div>
    </section>
  );
}

function Carregando({ isPending, isError, oque }: { isPending: boolean; isError: boolean; oque: string }) {
  if (isPending) {
    return (
      <Esqueleto />
    );
  }
  if (isError) {
    return (
      <p role="alert" className="text-erro">
        Não foi possível carregar {oque}.
      </p>
    );
  }
  return null;
}

function Resumo() {
  const { data, isPending, isError } = useDashboard();
  if (!data) return <Carregando isPending={isPending} isError={isError} oque="o resumo" />;
  return <ResumoConteudo d={data} />;
}

function Cartao({ titulo, valor, destaque }: { titulo: string; valor: number; destaque?: string }) {
  return (
    <div className={`cartao-painel ${destaque ?? ''}`}>
      <p className="rotulo">{titulo}</p>
      <p className="numero mt-3 text-[1.75rem]">{formatarCentavos(valor)}</p>
    </div>
  );
}

function ResumoConteudo({ d }: { d: Dashboard }) {
  const pct = (parte: number, todo: number) => `${todo > 0 ? Math.min(100, Math.round((parte / todo) * 100)) : 0}%`;
  // Compara o reservado com tudo o que ainda vai sair, contando as estimativas.
  const sobra = d.totais.reservadoCentavos - (d.totais.estimadoCentavos - d.totais.pagoCentavos);
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Totais">
        <Cartao titulo="Previsto" valor={d.totais.previstoCentavos} />
        <Cartao titulo="Contratado" valor={d.totais.contratadoCentavos} />
        <Cartao titulo="Estimado (com cotações)" valor={d.totais.estimadoCentavos} />
        <Cartao titulo="Pago" valor={d.totais.pagoCentavos} />
        <Cartao titulo="Falta pagar" valor={d.totais.faltaPagarCentavos} />
        <Cartao titulo="Reservado" valor={d.totais.reservadoCentavos} />
        <Cartao
          titulo={sobra >= 0 ? 'Sobra depois de pagar tudo' : 'Falta juntar'}
          valor={Math.abs(sobra)}
          destaque={sobra >= 0 ? 'border-rose-fundo/40' : 'border-erro/40 bg-erro/5'}
        />
      </div>

      <Reservas reservas={d.reservas} total={d.totais.reservadoCentavos} />

      {d.fornecedoresSemContrato.length > 0 && (
        <section aria-labelledby="sem-contrato" className="rounded-card border border-linha-forte bg-pessego-claro/40 p-5">
          <h2 id="sem-contrato" className="text-2xl">
            Contratados sem valor lançado
          </h2>
          <p className="mt-1 text-sm text-grafite-suave">Lance o contrato na página do fornecedor para entrar nos totais.</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {d.fornecedoresSemContrato.map((f) => (
              <li key={f.id}>
                <Link to={`/painel/fornecedores/${f.id}`} className="acao-secundaria min-h-8 px-3 text-sm">
                  {f.nome}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {d.atrasadas.length > 0 && (
        <section aria-labelledby="atrasadas" className="rounded-card border border-erro/30 bg-erro/5 p-5">
          <h2 id="atrasadas" className="text-2xl text-erro">
            Parcelas atrasadas
          </h2>
          <ListaParcelas itens={d.atrasadas} />
        </section>
      )}

      <section aria-labelledby="proximos">
        <h2 id="proximos" className="text-2xl">
          Próximos 30 dias
        </h2>
        {d.proximosVencimentos.length === 0 ? (
          <p className="mt-2 text-grafite-suave">Nenhum vencimento nos próximos 30 dias.</p>
        ) : (
          <ListaParcelas itens={d.proximosVencimentos} />
        )}
      </section>

      {d.porFornecedor.length > 0 && (
        <section aria-labelledby="por-fornecedor">
          <h2 id="por-fornecedor" className="text-2xl">
            Por fornecedor
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Fornecedor</th>
                  <th className="num">Contratado</th>
                  <th className="num">Estimado</th>
                  <th className="num">Pago</th>
                  <th className="num">Falta</th>
                  <th className="w-1/4">Pago do total</th>
                </tr>
              </thead>
              <tbody>
                {d.porFornecedor.map((f) => {
                  const total = f.contratadoCentavos + (f.estimadoCentavos ?? 0);
                  const falta = total - f.pagoCentavos;
                  return (
                    <tr key={f.fornecedorId}>
                      <td>
                        <Link to={`/painel/fornecedores/${f.fornecedorId}`} className="font-medium hover:underline">
                          {f.nome}
                        </Link>
                      </td>
                      <td className="num">{f.estimadoCentavos === null ? formatarCentavos(f.contratadoCentavos) : '—'}</td>
                      <td className="num text-grafite-suave">{f.estimadoCentavos === null ? '—' : formatarCentavos(f.estimadoCentavos)}</td>
                      <td className="num">{formatarCentavos(f.pagoCentavos)}</td>
                      <td className={`num ${falta > 0 ? 'font-medium text-rose-fundo' : 'text-grafite-suave'}`}>{formatarCentavos(falta)}</td>
                      <td>
                        <div className="barra" aria-hidden="true">
                          <span style={{ width: pct(f.pagoCentavos, total) }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section aria-labelledby="por-categoria">
        <h2 id="por-categoria" className="text-2xl">
          Por categoria
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="tabela">
            <thead>
              <tr>
                <th>Categoria</th>
                <th className="num">Previsto</th>
                <th className="num">Contratado</th>
                <th className="num">Pago</th>
                <th className="w-1/4">Pago do contratado</th>
              </tr>
            </thead>
            <tbody>
              {d.categorias.map((c) => {
                const vazia = c.previstoCentavos + c.contratadoCentavos + c.pagoCentavos === 0;
                return (
                  <tr key={c.id} className={vazia ? 'text-grafite-suave' : ''}>
                    <td className={vazia ? '' : 'font-medium'}>{c.nome}</td>
                    <td className="num">{formatarCentavos(c.previstoCentavos)}</td>
                    <td className="num">{formatarCentavos(c.contratadoCentavos)}</td>
                    <td className="num">{formatarCentavos(c.pagoCentavos)}</td>
                    <td>
                      <div className="barra" aria-hidden="true">
                        <span style={{ width: pct(c.pagoCentavos, c.contratadoCentavos) }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  );
}

function ListaParcelas({ itens }: { itens: ParcelaResumo[] }) {
  return (
    <ul className="mt-2 divide-y divide-linha">
      {itens.map((p) => (
        <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
          <span>
            {formatDataCurta(p.vencimento)} · {p.contratoDescricao}{' '}
            <span className="rotulo">({p.categoriaNome})</span>
          </span>
          <strong>{formatarCentavos(p.valorCentavos)}</strong>
        </li>
      ))}
    </ul>
  );
}

// ---------- categorias ----------

function Categorias() {
  const { data, isPending, isError } = useCategorias();
  const criar = useCriarCategoria();
  const [nome, setNome] = useState('');

  if (!data) return <Carregando isPending={isPending} isError={isError} oque="as categorias" />;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nome.trim()) return;
    criar.mutate({ nome: nome.trim() }, { onSuccess: () => setNome('') });
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {data.map((c) => (
          <LinhaCategoria key={`${c.id}-${c.previstoCentavos}-${c.nome}`} c={c} />
        ))}
      </ul>
      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2" aria-label="Nova categoria">
        <label className="block">
          <span className="rotulo">Nova categoria</span>
          <input
            maxLength={60}
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              criar.reset();
            }}
            className={inputClass}
          />
        </label>
        <button type="submit" disabled={!nome.trim() || criar.isPending} className="acao">
          Adicionar
        </button>
        {criar.isError && (
          <p role="alert" className="text-erro">
            {criar.error instanceof ApiError && criar.error.code === 'CATEGORIA_DUPLICADA'
              ? 'Já existe uma categoria com esse nome.'
              : 'Não foi possível criar a categoria.'}
          </p>
        )}
      </form>
    </div>
  );
}

function LinhaCategoria({ c }: { c: Categoria }) {
  const atualizar = useAtualizarCategoria();
  const excluir = useExcluirCategoria();
  const [previsto, setPrevisto] = useState(centavosParaInput(c.previstoCentavos));
  const valor = parseCentavos(previsto);

  return (
    <li className="flex flex-wrap items-end gap-3 cartao-painel p-3">
      <span className="min-w-40 flex-1">{c.nome}</span>
      <label className="block">
        <span className="rotulo">Previsto (R$) de {c.nome}</span>
        <input
          inputMode="decimal"
          value={previsto}
          onChange={(e) => {
            setPrevisto(e.target.value);
            atualizar.reset();
          }}
          className={inputClass}
        />
      </label>
      <button
        type="button"
        disabled={valor === null || valor === c.previstoCentavos || atualizar.isPending}
        onClick={() => valor !== null && atualizar.mutate({ id: c.id, previstoCentavos: valor })}
        className="acao"
      >
        Salvar
      </button>
      <button
        type="button"
        aria-label={`Excluir categoria ${c.nome}`}
        onClick={() => excluir.mutate(c.id)}
        className="px-2 py-2 text-sm acao-link"
      >
        Excluir
      </button>
      {valor === null && previsto !== '' && (
        <p role="alert" className="w-full text-sm text-erro">
          Valor inválido.
        </p>
      )}
      {excluir.isError && (
        <p role="alert" className="w-full text-sm text-erro">
          {excluir.error instanceof ApiError && excluir.error.code === 'CATEGORIA_EM_USO'
            ? 'Há contratos nesta categoria.'
            : 'Não foi possível excluir.'}
        </p>
      )}
    </li>
  );
}

// ---------- contratos ----------

function AbaPessoas() {
  const pagadores = usePagadores();
  if (!pagadores.data) return <Carregando isPending={pagadores.isPending} isError={pagadores.isError} oque="as pessoas" />;
  return <Pessoas pagadores={pagadores.data} />;
}

function Contratos({ onAdicionarPessoa }: { onAdicionarPessoa: () => void }) {
  const contratos = useContratos();
  const categorias = useCategorias();
  const pagadores = usePagadores();
  const [filtro, setFiltro] = useState<FiltroPagador>([]);
  const [situacoes, setSituacoes] = useState<Situacao[]>([]);
  if (!contratos.data || !categorias.data) {
    return (
      <Carregando
        isPending={contratos.isPending || categorias.isPending}
        isError={contratos.isError || categorias.isError}
        oque="os contratos"
      />
    );
  }
  const visiveis = contratos.data.filter(
    (c) =>
      (filtro.length === 0 || c.parcelas.some((p) => passaFiltro(filtro, p.pagadorId))) &&
      (situacoes.length === 0 || situacoes.includes(situacaoContrato(c))),
  );
  return (
    <div className="space-y-6">
      <QuemPaga contratos={contratos.data} pagadores={pagadores.data ?? []} filtro={filtro} onFiltro={setFiltro} onAdicionarPessoa={onAdicionarPessoa} />
      <NovoContrato categorias={categorias.data} />
      {contratos.data.length > 0 && <FiltroSituacao contratos={contratos.data} valor={situacoes} onMudar={setSituacoes} />}
      {contratos.data.length === 0 && <Vazio>Nenhum contrato ainda.</Vazio>}
      {contratos.data.length > 0 && visiveis.length === 0 && <Vazio>Nenhum contrato com esse filtro.</Vazio>}
      {visiveis.map((c) => (
        <CartaoContrato key={c.id} c={c} filtro={filtro} />
      ))}
    </div>
  );
}

/** Pago, parcialmente pago e não pago; dá para marcar mais de um. Nada marcado = todos. */
function FiltroSituacao({ contratos, valor, onMudar }: { contratos: Contrato[]; valor: Situacao[]; onMudar: (v: Situacao[]) => void }) {
  return (
    <div role="group" aria-label="Filtrar por situação" className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-grafite-suave">Mostrar:</span>
      {SITUACOES.map(([s, rotulo]) => {
        const ativo = valor.includes(s);
        const total = contratos.filter((c) => situacaoContrato(c) === s).length;
        return (
          <button
            key={s}
            type="button"
            aria-pressed={ativo}
            onClick={() => onMudar(ativo ? valor.filter((x) => x !== s) : [...valor, s])}
            className={`rounded-full border px-3 py-1 text-sm transition-colors ${ativo ? 'border-grafite bg-grafite text-white' : 'border-linha hover:bg-nevoa'}`}
          >
            {rotulo} ({total})
          </button>
        );
      })}
      {valor.length > 0 && (
        <button type="button" onClick={() => onMudar([])} className="acao-link text-sm">
          Todos
        </button>
      )}
    </div>
  );
}

function NovoContrato({ categorias }: { categorias: Categoria[] }) {
  const criar = useCriarContrato();
  const fornecedores = useFornecedores();
  const [categoriaId, setCategoriaId] = useState(categorias[0]?.id ?? 0);
  const [fornecedorId, setFornecedorId] = useState<number | null>(null);
  const [pagadorId, setPagadorId] = useState<number | null>(null);
  const pagadores = usePagadores();
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const centavos = parseCentavos(valor);
  const valido = descricao.trim() !== '' && centavos !== null && centavos > 0 && categoriaId > 0;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valido) return;
    criar.mutate(
      { categoriaId, fornecedorId, pagadorId, descricao: descricao.trim(), valorContratadoCentavos: centavos! },
      {
        onSuccess: () => {
          setDescricao('');
          setValor('');
          setFornecedorId(null);
        },
      },
    );
  }

  return (
    <form onSubmit={onSubmit} aria-label="Novo contrato" className="grid gap-3 cartao-painel sm:grid-cols-3 lg:grid-cols-6">
      <label className="block sm:col-span-2">
        <span className="rotulo">Descrição</span>
        <input maxLength={140} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={inputClass} />
      </label>
      <label className="block">
        <span className="rotulo">Categoria</span>
        <select value={categoriaId} onChange={(e) => setCategoriaId(Number(e.target.value))} className={inputClass}>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="rotulo">Fornecedor</span>
        <select
          value={fornecedorId ?? ''}
          onChange={(e) => setFornecedorId(e.target.value === '' ? null : Number(e.target.value))}
          className={inputClass}
        >
          <option value="">Nenhum</option>
          {(fornecedores.data ?? []).map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="rotulo">Valor contratado (R$)</span>
        <input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} className={inputClass} />
      </label>
      <label className="block">
        <span className="rotulo">Quem paga</span>
        <SelectPagador pagadores={pagadores.data ?? []} valor={pagadorId} onMudar={setPagadorId} rotulo="Quem paga" />
      </label>
      <div className="sm:col-span-3 lg:col-span-6">
        <button type="submit" disabled={!valido || criar.isPending} className="acao">
          Adicionar contrato
        </button>
        {criar.isError && (
          <span role="alert" className="ml-3 text-erro">
            Não foi possível criar o contrato.
          </span>
        )}
      </div>
    </form>
  );
}

export function CartaoContrato({ c, filtro = [] }: { c: Contrato; filtro?: FiltroPagador }) {
  const gerar = useGerarParcelas();
  const excluir = useExcluirContrato();
  const [editando, setEditando] = useState(false);
  const [quantidade, setQuantidade] = useState('1');
  const [primeiro, setPrimeiro] = useState('');
  const restante = c.valorContratadoCentavos - c.parceladoCentavos;

  function onGerar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = Number(quantidade);
    if (!primeiro || !Number.isInteger(q) || q < 1 || restante <= 0) return;
    gerar.mutate({ contratoId: c.id, quantidade: q, primeiroVencimento: primeiro, valorTotalCentavos: restante });
  }

  return (
    <article aria-label={`Contrato ${c.descricao}`} className="cartao-painel">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex flex-wrap items-center gap-2 text-xl">
            {c.descricao}
            {situacaoContrato(c) === 'pago' && <span className="selo bg-rose-claro text-sm text-rose-fundo">Pago</span>}
          </h2>
          <p className="text-sm text-grafite-suave">
            {c.categoriaNome}
            {c.fornecedorNome ? ` · ${c.fornecedorNome}` : ''}
          </p>
        </div>
        <div className="flex items-start gap-3">
          <div className="text-right text-sm">
            <p>Contratado {formatarCentavos(c.valorContratadoCentavos)}</p>
            <p className="text-rose-fundo">Pago {formatarCentavos(c.pagoCentavos)}</p>
          </div>
          {c.viagemId === null ? (
            <button type="button" aria-expanded={editando} onClick={() => setEditando(!editando)} className="acao-secundaria min-h-8 px-3 text-sm">
              {editando ? 'Fechar' : 'Editar'}
            </button>
          ) : (
            <Link to={`/painel/viagens/${c.viagemId}`} className="acao-secundaria min-h-8 px-3 text-sm">
              Editar na viagem
            </Link>
          )}
        </div>
      </div>
      {editando && <EditarContrato c={c} onFechar={() => setEditando(false)} />}

      <ul className="mt-3 divide-y divide-linha">
        {c.parcelas
          .filter((p) => passaFiltro(filtro, p.pagadorId))
          .map((p) => (
            <LinhaParcela key={p.id} p={p} outrasPendentes={c.parcelas.filter((o) => o.id !== p.id && o.status === 'pendente').length} />
          ))}
      </ul>

      {restante > 0 && (
        <form onSubmit={onGerar} className="mt-3 flex flex-wrap items-end gap-2" aria-label={`Gerar parcelas de ${c.descricao}`}>
          <p className="w-full text-sm text-grafite-suave">Falta parcelar {formatarCentavos(restante)}.</p>
          <label className="block">
            <span className="rotulo">Parcelas</span>
            <input type="number" min={1} max={60} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className="rotulo">Primeiro vencimento</span>
            <input type="date" value={primeiro} onChange={(e) => setPrimeiro(e.target.value)} className={inputClass} />
          </label>
          <button type="submit" disabled={!primeiro || gerar.isPending} className="acao">
            Gerar parcelas
          </button>
          {gerar.isError && (
            <p role="alert" className="w-full text-sm text-erro">
              Não foi possível gerar as parcelas.
            </p>
          )}
        </form>
      )}
      <button type="button" onClick={() => excluir.mutate(c.id)} className="mt-3 text-sm acao-perigo">
        Excluir contrato
      </button>
    </article>
  );
}

/** Descrição, categoria, fornecedor e valor de um contrato já lançado. */
function EditarContrato({ c, onFechar }: { c: Contrato; onFechar: () => void }) {
  const salvar = useAtualizarContrato();
  const categorias = useCategorias();
  const fornecedores = useFornecedores();
  const pagadores = usePagadores();
  const [d, setD] = useState({
    descricao: c.descricao,
    categoriaId: c.categoriaId,
    fornecedorId: c.fornecedorId,
    pagadorId: c.pagadorId,
    valor: centavosParaInput(c.valorContratadoCentavos),
  });
  const centavos = parseCentavos(d.valor);
  const valido = d.descricao.trim() !== '' && centavos !== null && centavos > 0;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valido) return;
    salvar.mutate(
      {
        id: c.id,
        descricao: d.descricao.trim(),
        categoriaId: d.categoriaId,
        fornecedorId: d.fornecedorId,
        pagadorId: d.pagadorId,
        valorContratadoCentavos: centavos!,
      },
      { onSuccess: onFechar },
    );
  }

  return (
    <form onSubmit={onSubmit} aria-label={`Editar contrato ${c.descricao}`} className="mt-3 grid gap-3 rounded-card bg-nevoa p-3 sm:grid-cols-2">
      <label className="block">
        <span className="rotulo">Descrição</span>
        <input maxLength={140} value={d.descricao} onChange={(e) => setD({ ...d, descricao: e.target.value })} className={inputClass} />
      </label>
      <label className="block">
        <span className="rotulo">Valor contratado (R$)</span>
        <input inputMode="decimal" value={d.valor} onChange={(e) => setD({ ...d, valor: e.target.value })} className={inputClass} />
      </label>
      <label className="block">
        <span className="rotulo">Categoria</span>
        <select value={d.categoriaId} onChange={(e) => setD({ ...d, categoriaId: Number(e.target.value) })} className={inputClass}>
          {(categorias.data ?? []).map((k) => (
            <option key={k.id} value={k.id}>
              {k.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="rotulo">Fornecedor</span>
        <select
          value={d.fornecedorId ?? ''}
          onChange={(e) => setD({ ...d, fornecedorId: e.target.value === '' ? null : Number(e.target.value) })}
          className={inputClass}
        >
          <option value="">Nenhum</option>
          {(fornecedores.data ?? []).map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="block sm:col-span-2">
        <span className="rotulo">Quem paga</span>
        <SelectPagador pagadores={pagadores.data ?? []} valor={d.pagadorId} onMudar={(pagadorId) => setD({ ...d, pagadorId })} rotulo="Quem paga" />
        <span className="mt-1 block text-xs text-grafite-suave">Vale para as parcelas novas e as que seguiam o padrão antigo.</span>
      </label>
      {salvar.isError && (
        <p role="alert" className="text-sm text-erro sm:col-span-2">
          {salvar.error instanceof ApiError ? salvar.error.message : 'Não foi possível salvar o contrato.'}
        </p>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={!valido || salvar.isPending} className="acao">
          Salvar
        </button>
        <button type="button" onClick={onFechar} className="acao-discreta">
          Cancelar
        </button>
      </div>
    </form>
  );
}

function LinhaParcela({ p, outrasPendentes }: { p: Parcela; outrasPendentes: number }) {
  const editar = useEditarParcela();
  const pagadores = usePagadores().data ?? [];
  const [dividindo, setDividindo] = useState(false);
  const [editando, setEditando] = useState(false);
  const [edicao, setEdicao] = useState({ vencimento: p.vencimento, valor: centavosParaInput(p.valorCentavos) });
  const pagar = usePagarParcela();
  const desfazer = useDesfazerPagamento();
  const excluir = useExcluirParcela();
  const [pagando, setPagando] = useState(false);
  const [pagoEm, setPagoEm] = useState('');
  const [valorPago, setValorPago] = useState(centavosParaInput(p.valorCentavos));
  const [comprovante, setComprovante] = useState<number | null>(null);
  const valorPagoCentavos = parseCentavos(valorPago);
  const valorPagoValido = valorPagoCentavos !== null && valorPagoCentavos > 0 && valorPagoCentavos <= p.valorCentavos;

  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center gap-3">
        <span className={p.atrasada ? 'text-erro' : ''}>{formatDataCurta(p.vencimento)}</span>
        <strong>{formatarCentavos(p.valorCentavos)}</strong>
        {p.status === 'pago' ? (
          <span className="selo bg-rose-claro text-rose-fundo">Pago em {formatDataCurta(p.pagoEm!)}</span>
        ) : p.atrasada ? (
          <span className="selo selo-ponto bg-erro/10 text-erro">Atrasada</span>
        ) : (
          <span className="selo bg-nevoa-escuro text-grafite-suave">Pendente</span>
        )}
        {pagadores.length > 0 && (
          <SelectPagador
            pagadores={pagadores}
            valor={p.pagadorId}
            onMudar={(pagadorId) => editar.mutate({ id: p.id, pagadorId })}
            rotulo="Quem paga esta parcela"
            className="rounded-botao border border-linha bg-transparent px-2 py-0.5 text-sm"
          />
        )}
        {p.comprovanteArquivoId && (
          <a href={urlArquivo(p.comprovanteArquivoId)} target="_blank" rel="noreferrer" className="acao-link text-sm">
            comprovante
          </a>
        )}
        {p.status === 'pendente' ? (
          <button type="button" onClick={() => setPagando(true)} className="text-sm acao-link">
            Registrar pagamento
          </button>
        ) : (
          <button type="button" onClick={() => desfazer.mutate(p.id)} className="text-sm acao-link text-grafite-suave">
            Desfazer pagamento
          </button>
        )}
        <button type="button" aria-label="Editar parcela" aria-expanded={editando} onClick={() => setEditando(!editando)} className="text-sm acao-link text-grafite-suave">
          Editar
        </button>
        {pagadores.length > 0 && (
          <button type="button" aria-expanded={dividindo} onClick={() => setDividindo(!dividindo)} className="text-sm acao-link text-grafite-suave">
            Dividir
          </button>
        )}
        <button type="button" aria-label="Excluir parcela" onClick={() => excluir.mutate(p.id)} className="text-sm acao-link text-grafite-suave">
          Excluir
        </button>
      </div>
      {dividindo && <DividirParcela p={p} pagadores={pagadores} outrasPendentes={outrasPendentes} onFechar={() => setDividindo(false)} />}
      {editando && (
        <form
          aria-label="Editar parcela"
          onSubmit={(e) => {
            e.preventDefault();
            const valorCentavos = parseCentavos(edicao.valor);
            if (!edicao.vencimento || valorCentavos === null || valorCentavos <= 0) return;
            editar.mutate({ id: p.id, vencimento: edicao.vencimento, valorCentavos }, { onSuccess: () => setEditando(false) });
          }}
          className="mt-2 flex flex-wrap items-end gap-3 rounded-card bg-nevoa p-3"
        >
          <label className="block">
            <span className="rotulo">Vencimento</span>
            <input type="date" value={edicao.vencimento} onChange={(e) => setEdicao({ ...edicao, vencimento: e.target.value })} className={inputClass} />
          </label>
          <label className="block">
            <span className="rotulo">Valor (R$)</span>
            <input inputMode="decimal" value={edicao.valor} onChange={(e) => setEdicao({ ...edicao, valor: e.target.value })} className={inputClass} />
          </label>
          <button type="submit" disabled={editar.isPending} className="acao">
            Salvar parcela
          </button>
          {editar.isError && (
            <p role="alert" className="w-full text-sm text-erro">
              {editar.error instanceof ApiError ? editar.error.message : 'Não foi possível salvar a parcela.'}
            </p>
          )}
        </form>
      )}
      {pagando && p.status === 'pendente' && (
        <div className="mt-2 flex flex-wrap items-end gap-3 rounded-card bg-nevoa p-3">
          <label className="block">
            <span className="rotulo">Pago em</span>
            <input type="date" value={pagoEm} onChange={(e) => setPagoEm(e.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className="rotulo">Valor pago (R$)</span>
            <input inputMode="decimal" value={valorPago} onChange={(e) => setValorPago(e.target.value)} className={inputClass} />
          </label>
          <FileUpload label="Comprovante (opcional)" onEnviado={(a) => setComprovante(a.id)} />
          <button
            type="button"
            disabled={!pagoEm || !valorPagoValido || pagar.isPending}
            onClick={() =>
              pagar.mutate(
                { id: p.id, pagoEm, valorCentavos: valorPagoCentavos!, comprovanteArquivoId: comprovante },
                { onSuccess: () => setPagando(false) },
              )
            }
            className="acao"
          >
            Confirmar pagamento
          </button>
          {valorPagoValido && valorPagoCentavos! < p.valorCentavos && (
            <p className="w-full text-sm text-grafite-suave">
              Os {formatarCentavos(p.valorCentavos - valorPagoCentavos!)} restantes ficam como nova parcela pendente.
            </p>
          )}
          {pagar.isError && (
            <p role="alert" className="w-full text-sm text-erro">
              Não foi possível registrar o pagamento.
            </p>
          )}
        </div>
      )}
    </li>
  );
}
