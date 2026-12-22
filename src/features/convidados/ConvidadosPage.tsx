import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError } from '../../lib/api';
import { useAdiado } from '../../lib/useAdiado';
import { linkConvite } from '../../lib/whatsapp';
import { BotoesWhatsApp } from './BotoesWhatsApp';
import { CartaoLgpd } from './CartaoLgpd';
import { Dialogo, FormGrupo, GrupoGaveta } from './GrupoGaveta';
import { ApagarEmMassa } from './ApagarEmMassa';
import { ImportarPlanilha } from './ImportarPlanilha';
import { baixarCsvConvidados } from './exportarCsv';
import { inputClass } from '../fornecedores/FornecedoresPage';
import {
  LABEL_FUNCAO,
  LABEL_LADO,
  LABEL_RSVP,
  LABEL_TIPO,
  useAtualizarConvidado,
  useCriarConvidado,
  useExcluirConvidado,
  useGrupos,
  useResumo,
  type Convidado,
  type Funcao,
  type Grupo,
  type Lado,
  type Rsvp,
  type Tipo,
  passaFiltros,
  type Filtros,
} from './useConvidados';
import { IconePainel } from '../painel/IconePainel';
import { Avatar } from '../painel/Avatar';
import { BotaoSegurar } from '../painel/BotaoSegurar';
import { Esqueleto } from '../painel/Esqueleto';
import { Vazio } from '../painel/Vazio';

const SEM_FILTRO: Filtros = { lado: '', tipo: '', funcao: [], rsvp: [], festa: [] };

type Modal =
  | { tipo: 'grupo'; grupoId?: number }
  | { tipo: 'convidado'; grupoId?: number; convidado?: Convidado }
  | { tipo: 'importar' }
  | { tipo: 'apagar' };

/** Ações extras por grupo (link do convite, WhatsApp) entram por aqui nas próximas histórias. */
export type AcoesGrupo = (g: Grupo) => ReactNode;

export function ConvidadosPage({ acoesGrupo }: { acoesGrupo?: AcoesGrupo } = {}) {
  const [busca, setBusca] = useState('');
  const [filtros, setFiltros] = useState<Filtros>(SEM_FILTRO);
  const [modal, setModal] = useState<Modal | null>(null);
  const [naoConfirmados, setNaoConfirmados] = useState(false);
  const grupos = useGrupos(useAdiado(busca, 250), naoConfirmados);
  const visiveis = useMemo(() => {
    const algumFiltro = Object.values(filtros).some((v) => v.length > 0);
    return (grupos.data ?? [])
      .map((g) => ({ g, convidados: g.convidados.filter((c) => passaFiltros(c, filtros)) }))
      .filter(({ convidados }) => !algumFiltro || convidados.length > 0);
  }, [grupos.data, filtros]);

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Convidados</h1>
          <p className="mt-2 text-grafite-suave">Cada grupo recebe um convite.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setModal({ tipo: 'apagar' })} className="acao-discreta text-erro">
            Apagar em massa
          </button>
          <button
            type="button"
            onClick={() => baixarCsvConvidados(visiveis)}
            disabled={visiveis.length === 0}
            className="acao-secundaria"
          >
            Exportar CSV
          </button>
          <a href="/modelo-convidados.xlsx" download className="acao-secundaria">
            Baixar modelo de planilha
          </a>
          <button type="button" onClick={() => setModal({ tipo: 'importar' })} className="acao-secundaria">
            Importar planilha
          </button>
          <button type="button" onClick={() => setModal({ tipo: 'grupo' })} className="acao-secundaria">
            <IconePainel nome="mais" />
            Novo grupo
          </button>
          <button type="button" onClick={() => setModal({ tipo: 'convidado' })} className="acao">
            <IconePainel nome="mais" />
            Novo convidado
          </button>
        </div>
      </div>

      <ResumoCartoes />

      <div className="mt-6 grid gap-3 sm:grid-cols-4 lg:grid-cols-[minmax(0,2fr)_repeat(5,minmax(0,1fr))]">
        <label className="block sm:col-span-4 lg:col-span-1">
          <span className="rotulo">Buscar</span>
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome do grupo ou convidado" className={inputClass} />
        </label>
        <Filtro label="Lado" valor={filtros.lado} opcoes={LABEL_LADO} onChange={(v) => setFiltros({ ...filtros, lado: v as Lado | '' })} />
        <Filtro label="Tipo" valor={filtros.tipo} opcoes={LABEL_TIPO} onChange={(v) => setFiltros({ ...filtros, tipo: v as Tipo | '' })} />
        <FiltroMultiplo label="Função" valores={filtros.funcao} opcoes={LABEL_FUNCAO} onChange={(funcao) => setFiltros({ ...filtros, funcao })} />
        <FiltroMultiplo label="RSVP" valores={filtros.rsvp} opcoes={LABEL_RSVP} onChange={(rsvp) => setFiltros({ ...filtros, rsvp })} />
        <FiltroMultiplo label="Festa" valores={filtros.festa} opcoes={LABEL_RSVP} onChange={(festa) => setFiltros({ ...filtros, festa })} />
      </div>
      <label className="mt-3 inline-flex items-center gap-2 text-sm">
        <input type="checkbox" checked={naoConfirmados} onChange={(e) => setNaoConfirmados(e.target.checked)} />
        <span>Só grupos com alguém sem resposta</span>
      </label>

      {grupos.isPending && (
        <Esqueleto className="mt-6" />
      )}
      {grupos.isError && !grupos.data && (
        <p role="alert" className="mt-6 text-erro">
          Não foi possível carregar os convidados.
        </p>
      )}
      {grupos.data && visiveis.length === 0 && <Vazio className="mt-6">Nenhum grupo encontrado.</Vazio>}

      <ul className="mt-6 grid gap-4 lg:grid-cols-2">
        {visiveis.map(({ g, convidados }) => (
          <li key={g.id}>
            <CartaoGrupo
              g={g}
              convidados={convidados}
              onEditar={() => setModal({ tipo: 'grupo', grupoId: g.id })}
              onNovoConvidado={() => setModal({ tipo: 'convidado', grupoId: g.id })}
              onEditarConvidado={(c) => setModal({ tipo: 'convidado', convidado: c })}
              acoes={
                <>
                  <BotoesWhatsApp g={g} lembrete={naoConfirmados} />
                  {acoesGrupo?.(g)}
                </>
              }
            />
          </li>
        ))}
      </ul>

      <CartaoLgpd />

      {modal?.tipo === 'importar' && <ImportarPlanilha onClose={() => setModal(null)} />}
      {modal?.tipo === 'apagar' && <ApagarEmMassa onClose={() => setModal(null)} />}
      {modal?.tipo === 'grupo' && <ModalGrupo grupoId={modal.grupoId} onClose={() => setModal(null)} />}
      {modal?.tipo === 'convidado' && (
        <ConvidadoModal
          convidado={modal.convidado}
          grupoId={modal.grupoId}
          grupos={grupos.data ?? []}
          onClose={() => setModal(null)}
        />
      )}
    </section>
  );
}

function Filtro<T extends string>({
  label,
  valor,
  opcoes,
  onChange,
}: {
  label: string;
  valor: T | '';
  opcoes: Record<T, string>;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="rotulo">{label}</span>
      <select value={valor} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="">Todos</option>
        {(Object.entries(opcoes) as [T, string][]).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

const BARRA_RSVP: [Rsvp, string][] = [
  ['vai', 'bg-rose-fundo'],
  ['nao_vai', 'bg-rose'],
  ['sem_resposta', 'bg-nevoa-escuro'],
];

function ResumoCartoes() {
  const { data } = useResumo();
  if (!data) return null;
  const itens: [string, number][] = [
    ['Pessoas', data.pessoas],
    ['Grupos', data.grupos],
    ['Adultos', data.adultos],
    ['Crianças', data.criancas],
    ['Na festa', data.festa],
    ['Padrinhos', data.porFuncao.padrinho],
    ['Madrinhas', data.porFuncao.madrinha],
  ];
  const largura = (n: number) => `${data.pessoas > 0 ? (n / data.pessoas) * 100 : 0}%`;
  return (
    <div className="cartao-painel mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
      <div>
        <p className="rotulo">Confirmados</p>
        <p className="numero mt-3">
          {data.porRsvp.vai} <span className="text-xl tracking-normal text-grafite-suave/70">de {data.pessoas}</span>
        </p>
        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-nevoa-escuro" aria-hidden="true">
          {BARRA_RSVP.map(([r, cor]) => (
            <span key={r} className={cor} style={{ width: largura(data.porRsvp[r]) }} />
          ))}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {BARRA_RSVP.map(([r, cor]) => (
            <li key={r} className="flex items-center gap-2 text-grafite-suave">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${cor}`} />
              <span className="font-semibold text-grafite">{data.porRsvp[r]}</span> {LABEL_RSVP[r].toLowerCase()}
            </li>
          ))}
        </ul>
      </div>
      <dl aria-label="Resumo" className="grid grid-cols-3 gap-x-6 gap-y-3 sm:grid-cols-7 lg:border-l lg:border-linha lg:pl-6">
        {itens.map(([rotulo, n]) => (
          <div key={rotulo}>
            <dt className="text-sm text-grafite-suave">{rotulo}</dt>
            <dd className="text-xl font-semibold tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const COR_RSVP: Record<Rsvp, string> = {
  sem_resposta: 'selo-alerta',
  vai: 'bg-rose-claro text-rose-fundo',
  nao_vai: 'bg-pessego-claro text-grafite',
};

function CartaoGrupo({
  g,
  convidados,
  onEditar,
  onNovoConvidado,
  onEditarConvidado,
  acoes,
}: {
  g: Grupo;
  convidados: Convidado[];
  onEditar: () => void;
  onNovoConvidado: () => void;
  onEditarConvidado: (c: Convidado) => void;
  acoes?: ReactNode;
}) {
  return (
    <article aria-label={`Grupo ${g.nome}`} className="cartao-painel flex flex-col p-0">
      <div className="flex items-baseline justify-between gap-2 px-5 pt-4">
        <h2>
          <button type="button" onClick={onEditar} className="text-left hover:text-rose-fundo">
            {g.nome}
          </button>
        </h2>
        <button type="button" onClick={onEditar} className="text-sm acao-link text-grafite-suave">
          Editar grupo
        </button>
      </div>
      {convidados.length === 0 ? (
        <p className="px-5 py-3 text-sm text-grafite-suave">Nenhum convidado neste grupo.</p>
      ) : (
        <ul className="mt-2 flex-1 divide-y divide-linha/70 px-5">
          {convidados.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 py-2.5">
              <Avatar nome={c.nome} className="size-6" />
              <button type="button" onClick={() => onEditarConvidado(c)} className="mr-auto text-left font-medium hover:text-grafite">
                {c.nome}
              </button>
              {c.tipo === 'crianca' && <span className="selo bg-nevoa-escuro text-grafite-suave">Criança</span>}
              {!c.festa && <span className="selo bg-lavanda-claro text-grafite">Só cerimônia</span>}
              {c.funcao && <span className="selo bg-rose-claro text-rose-fundo">{LABEL_FUNCAO[c.funcao]}</span>}
              <span className="text-xs text-grafite-suave">{LABEL_LADO[c.lado]}</span>
              <span
                className={`selo ${COR_RSVP[c.rsvp]}`}
                title={c.rsvpEm ? `Respondeu em ${new Date(c.rsvpEm).toLocaleString('pt-BR')}` : undefined}
              >
                {LABEL_RSVP[c.rsvp]}
                {c.rsvpEm && ` · ${new Date(c.rsvpEm).toLocaleDateString('pt-BR')}`}
              </span>
              {c.festa && c.rsvp === 'vai' && <span className={`selo ${COR_RSVP[c.rsvpFesta]}`}>Festa: {LABEL_RSVP[c.rsvpFesta]}</span>}
              {c.acompanhantePermitido && (
                <span className="text-xs text-grafite-suave">
                  +1{c.acompanhanteNome ? `: ${c.acompanhanteNome}` : ''}
                  {c.acompanhanteRsvp !== 'sem_resposta' && ` · ${LABEL_RSVP[c.acompanhanteRsvp]}`}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-linha bg-nevoa/50 px-5 py-3">
        <button type="button" onClick={onNovoConvidado} className="text-sm acao-link">
          + Convidado neste grupo
        </button>
        <CopiarLink token={g.token} nome={g.nome} />
        {acoes}
      </div>
    </article>
  );
}

function CopiarLink({ token, nome }: { token: string; nome: string }) {
  const [copiado, setCopiado] = useState<'ok' | 'erro' | null>(null);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(linkConvite(token));
      setCopiado('ok');
    } catch {
      setCopiado('erro');
    }
  }
  return (
    <span className="text-sm">
      <button type="button" aria-label={`Copiar link do convite de ${nome}`} onClick={() => void copiar()} className="acao-link text-grafite-suave">
        Copiar link
      </button>
      {copiado === 'ok' && <span role="status" className="ml-1 text-rose-fundo">copiado!</span>}
      {copiado === 'erro' && (
        <span role="status" className="ml-1 break-all text-grafite-suave">
          {linkConvite(token)}
        </span>
      )}
    </span>
  );
}

/** Grupo existente abre a gaveta com as pessoas; sem id, cria um grupo novo. */
function ModalGrupo({ grupoId, onClose }: { grupoId?: number; onClose: () => void }) {
  // Todos os grupos, sem a busca e os filtros da página: mover e trazer pessoas precisa da lista inteira.
  const grupos = useGrupos('').data ?? [];
  if (grupoId !== undefined) {
    const grupo = grupos.find((g) => g.id === grupoId);
    // Ainda carregando, ou o grupo acabou de ser excluído.
    return grupo ? <GrupoGaveta grupo={grupo} grupos={grupos} onClose={onClose} /> : null;
  }
  return (
    <Dialogo titulo="Novo grupo" onClose={onClose} ocupado={false}>
      <FormGrupo onClose={onClose} />
    </Dialogo>
  );
}

function ConvidadoModal({
  convidado,
  grupoId,
  grupos,
  onClose,
}: {
  convidado?: Convidado;
  grupoId?: number;
  grupos: Grupo[];
  onClose: () => void;
}) {
  const criar = useCriarConvidado();
  const atualizar = useAtualizarConvidado();
  const excluir = useExcluirConvidado();
  const salvar = convidado ? atualizar : criar;
  const [d, setD] = useState({
    nome: convidado?.nome ?? '',
    grupoId: convidado?.grupoId ?? grupoId ?? 0,
    tipo: convidado?.tipo ?? ('adulto' as Tipo),
    lado: convidado?.lado ?? ('ambos' as Lado),
    funcao: convidado?.funcao ?? ('' as Funcao | ''),
    telefone: convidado?.telefone ?? '',
    email: convidado?.email ?? '',
    acompanhantePermitido: convidado?.acompanhantePermitido ?? false,
    acompanhanteNome: convidado?.acompanhanteNome ?? '',
    festa: convidado?.festa ?? true,
  });
  const ocupado = salvar.isPending || excluir.isPending;
  const campo = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => {
    salvar.reset();
    setD((x) => ({ ...x, [k]: v }));
  };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!d.nome.trim()) return;
    const dados = {
      nome: d.nome.trim(),
      // 0 = "novo grupo só com esta pessoa" (o servidor cria).
      ...(d.grupoId ? { grupoId: d.grupoId } : {}),
      tipo: d.tipo,
      lado: d.lado,
      funcao: d.funcao || null,
      telefone: d.telefone.trim() || null,
      email: d.email.trim() || null,
      acompanhantePermitido: d.acompanhantePermitido,
      acompanhanteNome: d.acompanhantePermitido ? d.acompanhanteNome.trim() || null : null,
      festa: d.festa,
    };
    if (convidado) atualizar.mutate({ id: convidado.id, ...dados }, { onSuccess: onClose });
    else criar.mutate(dados, { onSuccess: onClose });
  }

  return (
    <Dialogo titulo={convidado ? 'Editar convidado' : 'Novo convidado'} onClose={onClose} ocupado={ocupado}>
      <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate>
        <label className="block sm:col-span-2">
          <span className="rotulo">Nome</span>
          <input autoFocus maxLength={80} value={d.nome} onChange={(e) => campo('nome', e.target.value)} className={inputClass} />
        </label>
        <label className="block sm:col-span-2">
          <span className="rotulo">Grupo</span>
          <select value={d.grupoId} onChange={(e) => campo('grupoId', Number(e.target.value))} className={inputClass}>
            {!convidado && <option value={0}>Novo grupo só com esta pessoa</option>}
            {grupos.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="rotulo">Tipo</span>
          <select value={d.tipo} onChange={(e) => campo('tipo', e.target.value as Tipo)} className={inputClass}>
            {Object.entries(LABEL_TIPO).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="rotulo">Lado</span>
          <select value={d.lado} onChange={(e) => campo('lado', e.target.value as Lado)} className={inputClass}>
            {Object.entries(LABEL_LADO).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="rotulo">Função</span>
          <select value={d.funcao} onChange={(e) => campo('funcao', e.target.value as Funcao | '')} className={inputClass}>
            <option value="">Nenhuma</option>
            {Object.entries(LABEL_FUNCAO).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="rotulo">Telefone (WhatsApp)</span>
          <input type="tel" value={d.telefone} onChange={(e) => campo('telefone', e.target.value)} className={inputClass} />
        </label>
        <label className="block sm:col-span-2">
          <span className="rotulo">E-mail</span>
          <input type="email" value={d.email} onChange={(e) => campo('email', e.target.value)} className={inputClass} />
        </label>
        <label className="flex items-center gap-2 sm:col-span-2">
          <input type="checkbox" checked={d.festa} onChange={(e) => campo('festa', e.target.checked)} />
          <span>Também convidado para a festa</span>
        </label>
        <label className="flex items-center gap-2 sm:col-span-2">
          <input type="checkbox" checked={d.acompanhantePermitido} onChange={(e) => campo('acompanhantePermitido', e.target.checked)} />
          <span>Liberar acompanhante (+1)</span>
        </label>
        {d.acompanhantePermitido && (
          <label className="block sm:col-span-2">
            <span className="rotulo">Nome do acompanhante (o convidado pode preencher)</span>
            <input maxLength={80} value={d.acompanhanteNome} onChange={(e) => campo('acompanhanteNome', e.target.value)} className={inputClass} />
          </label>
        )}
        {salvar.isError && (
          <p role="alert" className="text-erro sm:col-span-2">
            {salvar.error instanceof ApiError && salvar.error.status === 400
              ? 'Confira os campos (telefone com DDD, e-mail válido).'
              : 'Não foi possível salvar o convidado.'}
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-2 sm:col-span-2">
          {convidado ? (
            <BotaoSegurar disabled={ocupado} onConfirmar={() => excluir.mutate(convidado.id, { onSuccess: onClose })}>
              Excluir convidado
            </BotaoSegurar>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="acao-discreta">
              Cancelar
            </button>
            <button type="submit" disabled={!d.nome.trim() || ocupado} className="acao">
              Salvar
            </button>
          </div>
        </div>
      </form>
    </Dialogo>
  );
}

/** Lista suspensa com caixas de seleção: nada marcado = todos. */
function FiltroMultiplo<T extends string>({
  label,
  valores,
  opcoes,
  onChange,
}: {
  label: string;
  valores: T[];
  opcoes: Record<T, string>;
  onChange: (v: T[]) => void;
}) {
  const caixa = useRef<HTMLDetailsElement>(null);
  const lista = Object.entries(opcoes) as [T, string][];
  const resumo = valores.length === 0 ? 'Todos' : lista.filter(([v]) => valores.includes(v)).map(([, l]) => l).join(', ');

  // Fecha ao clicar fora.
  useEffect(() => {
    const fora = (e: PointerEvent) => {
      if (caixa.current?.open && !caixa.current.contains(e.target as Node)) caixa.current.open = false;
    };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, []);

  return (
    <div className="block">
      <span className="rotulo">{label}</span>
      <details ref={caixa} className="relative">
        <summary aria-label={label} className={`${inputClass} flex cursor-pointer list-none items-center pr-9 [&::-webkit-details-marker]:hidden`}>
          <span className="truncate">{resumo}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="absolute right-3 size-4 text-grafite-suave" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m7 10 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <fieldset className="absolute z-20 mt-1 w-max min-w-full space-y-1 rounded-[0.625rem] border border-linha-forte bg-white p-2 shadow-sm">
          <legend className="sr-only">{label}</legend>
          {lista.map(([v, l]) => (
            <label key={v} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-grafite/5">
              <input
                type="checkbox"
                checked={valores.includes(v)}
                onChange={(e) => onChange(e.target.checked ? [...valores, v] : valores.filter((x) => x !== v))}
              />
              {l}
            </label>
          ))}
        </fieldset>
      </details>
    </div>
  );
}
