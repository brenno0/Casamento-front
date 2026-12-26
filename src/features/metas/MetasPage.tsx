import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { centavosParaInput, formatarCentavos, parseCentavos } from '../../lib/dinheiro';
import { BotaoSegurar } from '../painel/BotaoSegurar';
import { Esqueleto } from '../painel/Esqueleto';
import { Vazio } from '../painel/Vazio';
import { aporteNecessario, mesAlvo, mesesAte, montarEstrategias, projetarSaldo } from './estrategias';
import { GraficoSaldo } from './GraficoSaldo';

export interface Modelo {
  nome: string;
  url: string;
  valorCentavos: number | null;
}

export interface Meta {
  id: number;
  titulo: string;
  descricao: string;
  valorCentavos: number;
  guardadoCentavos: number;
  mensalCentavos: number;
  jurosAnualBp: number;
  prazoMeses: number;
  rendimentoAnualBp: number;
  dataAlvo: string | null;
  modelos: Modelo[];
  concluida: boolean;
}

type Campos = Partial<Omit<Meta, 'id'>>;

const KEY = ['painel', 'metas'] as const;

function useMetas() {
  const queryClient = useQueryClient();
  const recarregar = () => void queryClient.invalidateQueries({ queryKey: KEY });
  return {
    lista: useQuery({ queryKey: KEY, queryFn: () => api.get<Meta[]>('/painel/metas') }),
    criar: useMutation({ mutationFn: (d: Campos) => api.post('/painel/metas', d), onSuccess: recarregar }),
    atualizar: useMutation({ mutationFn: ({ id, ...d }: Campos & { id: number }) => api.put(`/painel/metas/${id}`, d), onSuccess: recarregar }),
    excluir: useMutation({ mutationFn: (id: number) => api.del(`/painel/metas/${id}`), onSuccess: recarregar }),
  };
}

export function MetasPage() {
  const { lista, criar, atualizar, excluir } = useMetas();
  const metas = lista.data ?? [];

  return (
    <section>
      <h1 className="text-4xl">Metas</h1>
      <p className="mt-2 text-grafite-suave">
        O que vocês querem conquistar juntos. Digam quanto cabe por mês e vejam os caminhos para chegar lá.
      </p>

      {metas.length > 0 && <Resumo metas={metas} />}

      <NovaMeta onCriar={(d) => criar.mutateAsync(d)} enviando={criar.isPending} />
      {criar.isError && (
        <p role="alert" className="mt-2 text-erro">
          Não foi possível criar a meta.
        </p>
      )}

      {lista.isPending && <Esqueleto className="mt-6" />}
      {lista.isError && (
        <p role="alert" className="mt-6 text-erro">
          Não foi possível carregar as metas.
        </p>
      )}
      {lista.isSuccess && metas.length === 0 && <Vazio className="mt-6">Nenhuma meta ainda.</Vazio>}
      {atualizar.isError && (
        <p role="alert" className="mt-6 text-erro">
          Não foi possível salvar. Confira os valores e os links.
        </p>
      )}

      <ul className="mt-6 space-y-4">
        {metas.map((m) => (
          <CartaoMeta
            key={m.id}
            meta={m}
            onSalvar={(d) => atualizar.mutate({ id: m.id, ...d })}
            onExcluir={() => excluir.mutate(m.id)}
            excluindo={excluir.isPending}
          />
        ))}
      </ul>
    </section>
  );
}

function Resumo({ metas }: { metas: Meta[] }) {
  const abertas = metas.filter((m) => !m.concluida);
  const guardado = abertas.reduce((t, m) => t + Math.min(m.guardadoCentavos, m.valorCentavos), 0);
  const total = abertas.reduce((t, m) => t + m.valorCentavos, 0);
  const conquistadas = metas.length - abertas.length;
  return (
    <div className="cartao-painel mt-6">
      <p className="text-sm text-grafite-suave">Vocês já têm</p>
      <p className="mt-1 text-3xl text-grafite tabular-nums">
        {formatarCentavos(guardado)} <span className="text-base text-grafite-suave">de {formatarCentavos(total)}</span>
      </p>
      <BarraProgresso valor={guardado} total={total} rotulo="Progresso geral das metas" />
      <p className="mt-2 text-sm text-grafite-suave">
        {abertas.length} {abertas.length === 1 ? 'meta em andamento' : 'metas em andamento'}
        {conquistadas > 0 && ` · ${conquistadas} ${conquistadas === 1 ? 'conquistada' : 'conquistadas'}`}
      </p>
    </div>
  );
}

function BarraProgresso({ valor, total, rotulo }: { valor: number; total: number; rotulo: string }) {
  const pct = total > 0 ? Math.min(100, (valor / total) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="mt-3 h-2 overflow-hidden rounded-full bg-grafite/10"
    >
      <div className="h-full bg-grafite" style={{ width: `${pct}%` }} />
    </div>
  );
}

function NovaMeta({ onCriar, enviando }: { onCriar: (d: Campos) => Promise<unknown>; enviando: boolean }) {
  const [titulo, setTitulo] = useState('');
  const [valor, setValor] = useState('');
  const valorCentavos = parseCentavos(valor);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!titulo.trim() || valorCentavos === null) return;
    await onCriar({ titulo, valorCentavos });
    setTitulo('');
    setValor('');
  }

  return (
    <form onSubmit={(e) => void enviar(e)} aria-label="Nova meta" className="cartao-painel mt-6 flex flex-wrap items-end gap-3">
      <label className="min-w-56 flex-1">
        <span className="rotulo">Meta</span>
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} placeholder="Armários da cozinha" className="entrada" />
      </label>
      <label className="w-40">
        <span className="rotulo">Valor (R$)</span>
        <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="12.000,00" className="entrada" />
      </label>
      <button type="submit" disabled={enviando || !titulo.trim() || valorCentavos === null} className="acao">
        Adicionar
      </button>
    </form>
  );
}

function CampoDinheiro({ rotulo, valor, onSalvar }: { rotulo: string; valor: number; onSalvar: (centavos: number) => void }) {
  return (
    <label className="block">
      <span className="rotulo">{rotulo}</span>
      <input
        defaultValue={centavosParaInput(valor)}
        inputMode="decimal"
        onBlur={(e) => {
          const c = parseCentavos(e.target.value || '0');
          if (c === null) e.target.value = centavosParaInput(valor);
          else if (c !== valor) onSalvar(c);
        }}
        className="entrada"
      />
    </label>
  );
}

function CartaoMeta({
  meta: m,
  onSalvar,
  onExcluir,
  excluindo,
}: {
  meta: Meta;
  onSalvar: (d: Campos) => void;
  onExcluir: () => void;
  excluindo: boolean;
}) {
  const progresso = m.valorCentavos > 0 ? Math.min(1, m.guardadoCentavos / m.valorCentavos) : 0;

  return (
    <li aria-label={m.titulo} className="cartao-painel space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-56 flex-1">
          <span className="rotulo">Meta</span>
          <input
            defaultValue={m.titulo}
            maxLength={120}
            onBlur={(e) => e.target.value.trim() && e.target.value !== m.titulo && onSalvar({ titulo: e.target.value })}
            className="entrada"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={m.concluida} onChange={(e) => onSalvar({ concluida: e.target.checked })} />
          Conquistada
        </label>
        <BotaoSegurar disabled={excluindo} onConfirmar={onExcluir} className="min-h-8 px-3">
          Excluir meta
        </BotaoSegurar>
      </div>

      <div>
        <div className="grid gap-3 sm:grid-cols-2">
          <CampoDinheiro rotulo="Valor (R$)" valor={m.valorCentavos} onSalvar={(c) => onSalvar({ valorCentavos: c })} />
          <CampoDinheiro rotulo="Já guardado (R$)" valor={m.guardadoCentavos} onSalvar={(c) => onSalvar({ guardadoCentavos: c })} />
        </div>
        <BarraProgresso valor={m.guardadoCentavos} total={m.valorCentavos} rotulo={`Progresso de ${m.titulo}`} />
        <p className="mt-1 text-sm text-grafite-suave">{Math.round(progresso * 100)}% guardado</p>
      </div>

      <Modelos modelos={m.modelos} onSalvar={(modelos) => onSalvar({ modelos })} />

      <label className="block">
        <span className="rotulo">Anotações</span>
        <textarea
          defaultValue={m.descricao}
          maxLength={1000}
          rows={2}
          onBlur={(e) => e.target.value !== m.descricao && onSalvar({ descricao: e.target.value })}
          className="entrada"
        />
      </label>

      {!m.concluida && <Plano meta={m} onSalvar={onSalvar} />}
    </li>
  );
}

function Modelos({ modelos, onSalvar }: { modelos: Modelo[]; onSalvar: (modelos: Modelo[]) => void }) {
  const [nome, setNome] = useState('');
  const [url, setUrl] = useState('');
  const [valor, setValor] = useState('');

  function adicionar(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    onSalvar([...modelos, { nome: nome.trim(), url: url.trim(), valorCentavos: parseCentavos(valor) }]);
    setNome('');
    setUrl('');
    setValor('');
  }

  return (
    <div>
      <h3 className="rotulo">Modelos e links</h3>
      {modelos.length > 0 && (
        <ul className="mt-1 divide-y divide-grafite/10">
          {modelos.map((mod, i) => (
            <li key={`${mod.nome}-${i}`} className="flex flex-wrap items-center gap-3 py-2 text-sm">
              {mod.url ? (
                <a href={mod.url} target="_blank" rel="noreferrer" className="acao-link">
                  {mod.nome}
                </a>
              ) : (
                <span>{mod.nome}</span>
              )}
              {mod.valorCentavos !== null && <span className="text-grafite-suave">{formatarCentavos(mod.valorCentavos)}</span>}
              <button
                type="button"
                onClick={() => onSalvar(modelos.filter((_, j) => j !== i))}
                aria-label={`Remover ${mod.nome}`}
                className="ml-auto text-grafite-suave hover:text-erro"
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={adicionar} aria-label="Novo modelo" className="mt-2 flex flex-wrap items-end gap-2">
        <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} placeholder="Modelo" aria-label="Modelo" className="entrada min-w-40 flex-1" />
        <input value={url} onChange={(e) => setUrl(e.target.value)} type="url" placeholder="Link (opcional)" aria-label="Link" className="entrada min-w-48 flex-[2]" />
        <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="R$ (opcional)" aria-label="Valor do modelo" className="entrada w-32" />
        <button type="submit" disabled={!nome.trim()} className="acao-secundaria">
          Adicionar modelo
        </button>
      </form>
    </div>
  );
}

function CampoPercentual({ rotulo, bp, onSalvar }: { rotulo: string; bp: number; onSalvar: (bp: number) => void }) {
  return (
    <label className="block">
      <span className="rotulo">{rotulo}</span>
      <input
        defaultValue={String(bp / 100).replace('.', ',')}
        inputMode="decimal"
        onBlur={(e) => {
          const novo = Math.round(Number(e.target.value.replace(',', '.') || '0') * 100);
          if (Number.isFinite(novo) && novo >= 0 && novo !== bp) onSalvar(novo);
        }}
        className="entrada"
      />
    </label>
  );
}

const mesLongo = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

function Plano({ meta: m, onSalvar }: { meta: Meta; onSalvar: (d: Campos) => void }) {
  const hoje = new Date();
  const estrategias = montarEstrategias(m);
  const meses = m.dataAlvo ? mesesAte(m.dataAlvo, hoje) : 0;
  const aporte = meses > 0 ? aporteNecessario(m.valorCentavos, m.guardadoCentavos, m.rendimentoAnualBp, meses) : 0;
  const vista = estrategias[0];
  // Gráfico: até a data alvo com o aporte necessário; sem data, o guardar à vista com o que cabe por mês.
  const [aporteGrafico, mesesGrafico] = meses > 0 ? [aporte, meses] : vista ? [m.mensalCentavos, vista.meses] : [0, 0];
  const saldos = projetarSaldo(m.guardadoCentavos, aporteGrafico, m.rendimentoAnualBp, Math.min(mesesGrafico, 120));

  return (
    <div className="rounded-xl bg-grafite/5 p-4">
      <h3 className="rotulo">Como chegar lá</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="rotulo">Quero até</span>
          <input
            type="month"
            defaultValue={m.dataAlvo ?? ''}
            onBlur={(e) => (e.target.value || null) !== m.dataAlvo && onSalvar({ dataAlvo: e.target.value || null })}
            className="entrada"
          />
        </label>
        <CampoPercentual rotulo="Guardado rende ao ano (%)" bp={m.rendimentoAnualBp} onSalvar={(bp) => onSalvar({ rendimentoAnualBp: bp })} />
        <CampoDinheiro rotulo="Cabe por mês (R$)" valor={m.mensalCentavos} onSalvar={(c) => onSalvar({ mensalCentavos: c })} />
      </div>

      {m.dataAlvo && <AteData meta={m} meses={meses} aporte={aporte} />}
      {saldos.length > 1 && <GraficoSaldo saldos={saldos} meta={m.valorCentavos} hoje={hoje} titulo={`Saldo projetado de ${m.titulo}`} />}

      <h3 className="rotulo mt-5">Se for financiar</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        <CampoPercentual rotulo="Juros do financiamento ao ano (%)" bp={m.jurosAnualBp} onSalvar={(bp) => onSalvar({ jurosAnualBp: bp })} />
        <label className="block">
          <span className="rotulo">Parcelas (meses)</span>
          <input
            type="number"
            min={1}
            max={600}
            defaultValue={m.prazoMeses}
            onBlur={(e) => {
              const n = Number(e.target.value);
              if (Number.isInteger(n) && n >= 1 && n <= 600 && n !== m.prazoMeses) onSalvar({ prazoMeses: n });
            }}
            className="entrada"
          />
        </label>
      </div>

      {estrategias.length === 0 ? (
        <p className="mt-3 text-sm text-grafite-suave">
          {m.guardadoCentavos >= m.valorCentavos ? 'Já dá para comprar à vista!' : 'Digam quanto cabe por mês para ver os caminhos.'}
        </p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {estrategias.map((e) => (
            <li key={e.titulo} className="rounded-lg bg-white/70 p-3 text-sm">
              <p className="font-medium text-grafite">{e.titulo}</p>
              <p className="mt-1 text-grafite-suave">{e.descricao}</p>
              <p className="mt-2">
                {e.meses} {e.meses === 1 ? 'mês' : 'meses'} · total {formatarCentavos(e.totalCentavos)}
                {e.jurosCentavos > 0 && <span className="text-grafite-suave"> ({formatarCentavos(e.jurosCentavos)} de juros)</span>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AteData({ meta: m, meses, aporte }: { meta: Meta; meses: number; aporte: number }) {
  const quando = mesLongo.format(mesAlvo(m.dataAlvo ?? ''));
  if (meses <= 0) return <p className="mt-3 text-sm text-erro">Essa data já passou. Escolham um mês daqui pra frente.</p>;
  if (aporte === 0) return <p className="mt-3 text-sm text-grafite">O que já têm guardado chega lá sozinho até {quando}.</p>;
  const rendimento = Math.round(m.valorCentavos - m.guardadoCentavos - aporte * meses);
  const cabe = m.mensalCentavos === 0 || aporte <= m.mensalCentavos;
  return (
    <div className="mt-4 rounded-lg bg-white/70 p-4">
      <p className="text-sm text-grafite-suave">Para chegar até {quando}</p>
      <p className="mt-1 text-2xl text-grafite tabular-nums">
        {formatarCentavos(aporte)}
        <span className="text-base text-grafite-suave"> por mês, durante {meses} {meses === 1 ? 'mês' : 'meses'}</span>
      </p>
      <p className="mt-1 text-sm text-grafite-suave">
        {rendimento > 0 && `O rendimento põe ${formatarCentavos(rendimento)} por vocês. `}
        {!cabe && `Passa do que cabe por mês (${formatarCentavos(m.mensalCentavos)}): estiquem a data ou aumentem o aporte.`}
      </p>
    </div>
  );
}
