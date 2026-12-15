import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { FileUpload } from '../../components/FileUpload';
import { ApiError } from '../../lib/api';
import { formatDataCurta } from '../../lib/date';
import { centavosParaInput, formatarCentavos, parseCentavos } from '../../lib/dinheiro';
import { urlArquivo } from '../../lib/upload';
import { BadgeStatus, inputClass } from './FornecedoresPage';
import {
  PROXIMOS,
  RESPONSAVEIS_FORNECEDOR,
  labelStatus,
  useAnexarContrato,
  useAtualizarFornecedor,
  useCriarOrcamento,
  useExcluirFornecedor,
  useExcluirOrcamento,
  useFornecedor,
  useMudarStatus,
  useRemoverContrato,
  type FornecedorDetalhe,
  type ResponsavelFornecedor,
} from './useFornecedores';
import { BotaoSegurar } from '../painel/BotaoSegurar';
import { PagamentosFornecedor } from './PagamentosFornecedor';
import { Esqueleto } from '../painel/Esqueleto';

export function FornecedorDetalhePage() {
  const id = Number(useParams().id);
  const { data, isPending, isError } = useFornecedor(id);

  if (isPending) {
    return (
      <Esqueleto />
    );
  }
  if (isError || !data) {
    return (
      <p role="alert" className="text-erro">
        Fornecedor não encontrado. <Link to="/painel/fornecedores" className="acao-link">Voltar</Link>
      </p>
    );
  }
  return <Detalhe key={`${data.id}`} f={data} />;
}

function Detalhe({ f }: { f: FornecedorDetalhe }) {
  const mudar = useMudarStatus(f.id);
  const anexarContrato = useAnexarContrato(f.id);
  const removerContrato = useRemoverContrato(f.id);
  // Fica no pai: o formulário remonta com os dados salvos e o "Salvo." continua visível.
  const salvarDados = useAtualizarFornecedor(f.id);
  const excluir = useExcluirFornecedor();
  const navigate = useNavigate();

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <nav aria-label="Caminho" className="flex items-center gap-1.5 text-sm text-grafite-suave">
            <Link to="/painel/fornecedores" className="transition-colors hover:text-grafite">
              Fornecedores
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-grafite">{f.nome}</span>
          </nav>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-4xl">{f.nome}</h1>
            <BadgeStatus status={f.status} />
          </div>
          <p className="text-grafite-suave">{f.categoria}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Mudar status">
          {PROXIMOS[f.status].map((s) => (
            <button
              key={s}
              type="button"
              disabled={mudar.isPending}
              onClick={() => mudar.mutate(s)}
              className={s === 'descartado' ? 'acao-secundaria' : 'acao'}
            >
              Marcar como {labelStatus(s).toLowerCase()}
            </button>
          ))}
          {mudar.isError && (
            <p role="alert" className="text-erro">
              Não foi possível mudar o status.
            </p>
          )}
        </div>
      </div>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Orcamentos f={f} />
          <PagamentosFornecedor f={f} />
          <section aria-labelledby="contrato-titulo" className="cartao-painel">
            <h2 id="contrato-titulo" className="text-2xl">
              Contrato
            </h2>
            {f.contratos.length > 0 ? (
              <ul className="mt-2 space-y-1">
                {f.contratos.map((c) => (
                  <li key={c.id}>
                    <a href={urlArquivo(c.id)} target="_blank" rel="noreferrer" className="acao-link">
                      {c.nomeOriginal}
                    </a>
                    <button
                      type="button"
                      aria-label={`Remover ${c.nomeOriginal}`}
                      onClick={() => removerContrato.mutate(c.id)}
                      className="ml-3 text-sm acao-link text-grafite-suave"
                    >
                      Remover
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-grafite-suave">Nenhum contrato anexado.</p>
            )}
            <div className="mt-3">
              <FileUpload
                label="Enviar contrato (PDF)"
                accept="application/pdf"
                onEnviado={(a) => anexarContrato.mutate(a.id)}
              />
            </div>
            {anexarContrato.isError && anexarContrato.error instanceof ApiError && anexarContrato.error.code === 'CONTRATO_DEVE_SER_PDF' && (
              <p role="alert" className="mt-1 text-sm text-erro">
                O contrato deve ser um PDF.
              </p>
            )}
          </section>
          <section aria-labelledby="tarefas-titulo" className="cartao-painel">
            <h2 id="tarefas-titulo" className="text-2xl">
              Tarefas vinculadas
            </h2>
            {f.tarefas.length === 0 ? (
              <p className="mt-2 text-grafite-suave">Nenhuma. Vincule pelo quadro de tarefas.</p>
            ) : (
              <ul className="mt-2 list-disc pl-6">
                {f.tarefas.map((t) => (
                  <li key={t.id}>{t.titulo}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <aside className="space-y-4">
          <div className="cartao-painel">
            <DadosForm
              key={[f.nome, f.categoria, f.telefone, f.email, f.site, f.observacoes, f.responsavel].join('|')}
              f={f}
              atualizar={salvarDados}
            />
          </div>
          <div className="px-1">
            <BotaoSegurar
              disabled={excluir.isPending}
              onConfirmar={() => excluir.mutate(f.id, { onSuccess: () => void navigate('/painel/fornecedores') })}
            >
              Excluir fornecedor
            </BotaoSegurar>
            {excluir.isError && (
              <p role="alert" className="mt-1 text-erro">
                Não foi possível excluir.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

function DadosForm({
  f,
  atualizar,
}: {
  f: FornecedorDetalhe;
  atualizar: ReturnType<typeof useAtualizarFornecedor>;
}) {
  const [dados, setDados] = useState({
    nome: f.nome,
    categoria: f.categoria,
    telefone: f.telefone ?? '',
    email: f.email ?? '',
    site: f.site ?? '',
    observacoes: f.observacoes ?? '',
    responsavel: f.responsavel,
    estimado: f.valorEstimadoCentavos === null ? '' : centavosParaInput(f.valorEstimadoCentavos),
  });
  const estimado = dados.estimado.trim() ? parseCentavos(dados.estimado) : null;
  const estimadoOk = !dados.estimado.trim() || (estimado !== null && estimado > 0);

  function campo<K extends keyof typeof dados>(k: K, v: (typeof dados)[K]) {
    atualizar.reset();
    setDados((d) => ({ ...d, [k]: v }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!estimadoOk) return;
    atualizar.mutate({
      valorEstimadoCentavos: estimado,
      nome: dados.nome.trim(),
      categoria: dados.categoria.trim(),
      telefone: dados.telefone.trim() || null,
      email: dados.email.trim() || null,
      site: dados.site.trim() || null,
      observacoes: dados.observacoes.trim() || null,
      responsavel: dados.responsavel,
    });
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate aria-label="Dados do fornecedor">
      <label className="block">
        <span className="rotulo">Nome</span>
        <input maxLength={120} value={dados.nome} onChange={(e) => campo('nome', e.target.value)} className={inputClass} />
      </label>
      <label className="block">
        <span className="rotulo">Categoria</span>
        <input maxLength={60} value={dados.categoria} onChange={(e) => campo('categoria', e.target.value)} className={inputClass} />
      </label>
      <div>
        <label className="block">
          <span className="rotulo">Valor estimado (R$)</span>
          <input
            inputMode="decimal"
            aria-describedby="estimado-dica"
            placeholder={f.menorOrcamentoCentavos === null ? 'Quanto vocês acham que vai custar' : `Menor orçamento: ${formatarCentavos(f.menorOrcamentoCentavos)}`}
            value={dados.estimado}
            onChange={(e) => campo('estimado', e.target.value)}
            className={inputClass}
          />
        </label>
        <p id="estimado-dica" className="mt-1 text-xs text-grafite-suave">
          Entra no financeiro até existir um contrato. Vazio: vale o menor orçamento.
        </p>
        {!estimadoOk && <p role="alert" className="mt-1 text-xs text-erro">Valor inválido.</p>}
      </div>
      <label className="block">
        <span className="rotulo">Telefone</span>
        <input type="tel" value={dados.telefone} onChange={(e) => campo('telefone', e.target.value)} className={inputClass} />
      </label>
      <label className="block">
        <span className="rotulo">E-mail</span>
        <input type="email" value={dados.email} onChange={(e) => campo('email', e.target.value)} className={inputClass} />
      </label>
      <label className="block">
        <span className="rotulo">Site ou Instagram</span>
        <input value={dados.site} onChange={(e) => campo('site', e.target.value)} className={inputClass} />
      </label>
      <label className="block">
        <span className="rotulo">Responsável</span>
        <select
          value={dados.responsavel}
          onChange={(e) => campo('responsavel', e.target.value as ResponsavelFornecedor)}
          className={inputClass}
        >
          {RESPONSAVEIS_FORNECEDOR.map((r) => (
            <option key={r.valor} value={r.valor}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="rotulo">Observações</span>
        <textarea rows={3} value={dados.observacoes} onChange={(e) => campo('observacoes', e.target.value)} className={inputClass} />
      </label>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={!dados.nome.trim() || !dados.categoria.trim() || atualizar.isPending}
          className="acao"
        >
          Salvar dados
        </button>
        {atualizar.isSuccess && <span role="status">Salvo.</span>}
        {atualizar.isError && (
          <span role="alert" className="text-erro">
            {atualizar.error instanceof ApiError && atualizar.error.status === 400
              ? `Não foi possível salvar: ${atualizar.error.message}`
              : 'Não foi possível salvar. Confira os campos.'}
          </span>
        )}
      </div>
    </form>
  );
}

function Orcamentos({ f }: { f: FornecedorDetalhe }) {
  const criar = useCriarOrcamento(f.id);
  const excluir = useExcluirOrcamento(f.id);
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [data, setData] = useState('');
  const [arquivoId, setArquivoId] = useState<number | null>(null);
  const valorCentavos = parseCentavos(valor);
  const valido = descricao.trim() !== '' && valorCentavos !== null && valorCentavos > 0 && data !== '';
  const menor = f.orcamentos[0]?.valorCentavos;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valido) return;
    criar.mutate(
      { descricao: descricao.trim(), valorCentavos: valorCentavos!, data, arquivoId },
      {
        onSuccess: () => {
          setDescricao('');
          setValor('');
          setData('');
          setArquivoId(null);
        },
      },
    );
  }

  return (
    <section aria-labelledby="orcamentos-titulo" className="cartao-painel">
      <h2 id="orcamentos-titulo" className="text-2xl">
        Orçamentos
      </h2>
      {f.orcamentos.length === 0 ? (
        <p className="mt-2 text-grafite-suave">Nenhum orçamento ainda.</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="tabela">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Data</th>
                <th className="num">Valor</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {f.orcamentos.map((o) => {
                const maisBarato = o.valorCentavos === menor;
                return (
                  <tr key={o.id} className={maisBarato ? 'bg-rose-claro/60' : ''} aria-label={maisBarato ? 'Menor orçamento' : undefined}>
                    <td>
                      {o.descricao}
                      {o.arquivo && (
                        <a href={urlArquivo(o.arquivo.id)} target="_blank" rel="noreferrer" className="acao-link ml-2 text-sm">
                          anexo
                        </a>
                      )}
                    </td>
                    <td className="text-grafite-suave tabular-nums">{formatDataCurta(o.data)}</td>
                    <td className="num font-semibold">
                      {formatarCentavos(o.valorCentavos)}
                      {maisBarato && <span className="ml-2 text-sm font-normal text-rose-fundo">menor</span>}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        aria-label={`Excluir orçamento ${o.descricao}`}
                        onClick={() => excluir.mutate(o.id)}
                        className="acao-perigo text-sm"
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-4 grid gap-3 sm:grid-cols-4" noValidate aria-label="Novo orçamento">
        <label className="block sm:col-span-2">
          <span className="rotulo">Descrição</span>
          <input maxLength={500} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="rotulo">Valor (R$)</span>
          <input inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="rotulo">Data</span>
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={inputClass} />
        </label>
        <div className="sm:col-span-3">
          <FileUpload label="Anexo (opcional)" onEnviado={(a) => setArquivoId(a.id)} />
          {arquivoId && <p className="text-sm text-rose-fundo">Anexo pronto.</p>}
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={!valido || criar.isPending}
            className="acao w-full"
          >
            Adicionar
          </button>
        </div>
        {valor !== '' && valorCentavos === null && (
          <p role="alert" className="text-sm text-erro sm:col-span-4">
            Valor inválido. Use o formato 1.234,56.
          </p>
        )}
        {criar.isError && (
          <p role="alert" className="text-sm text-erro sm:col-span-4">
            Não foi possível adicionar o orçamento.
          </p>
        )}
      </form>
    </section>
  );
}
