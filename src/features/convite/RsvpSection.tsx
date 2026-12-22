import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../../lib/api';
import { formatDataExtenso } from '../../lib/date';

type Resposta = 'sem_resposta' | 'vai' | 'nao_vai';

interface Pessoa {
  id: number;
  nome: string;
  tipo: 'adulto' | 'crianca';
  rsvp: Resposta;
  festa: boolean;
  rsvpFesta: Resposta;
  acompanhantePermitido: boolean;
  acompanhanteNome: string | null;
  acompanhanteRsvp: Resposta;
}

export interface RsvpGrupo {
  grupo: { nome: string; mensagem: string | null };
  prazo: string;
  bloqueado: boolean;
  convidados: Pessoa[];
}

const rsvpQueryKey = (token: string) => ['convite', token, 'rsvp'] as const;

type Opcao = 'vai' | 'nao_vai' | '';
type Escolha = { rsvp: Opcao; rsvpFesta: Opcao; acompanhanteRsvp: Opcao; acompanhante: string };

const opcao = (r: Resposta): Opcao => (r === 'sem_resposta' ? '' : r);
const textoResposta = (r: Resposta) => (r === 'vai' ? 'vai' : r === 'nao_vai' ? 'não vai' : 'sem resposta');
/** Festa só se pergunta a quem foi convidado e vai à cerimônia. */
const perguntaFesta = (c: Pessoa, esc: Escolha) => c.festa && esc.rsvp === 'vai';
/** O acompanhante só confirma se o titular vai. */
const perguntaAcompanhante = (c: Pessoa, esc: Escolha) => c.acompanhantePermitido && esc.rsvp === 'vai';

export function RsvpSection({ token }: { token: string }) {
  const { data, isPending, isError } = useQuery({
    queryKey: rsvpQueryKey(token),
    queryFn: () => api.get<RsvpGrupo>(`/convite/${encodeURIComponent(token)}/rsvp`),
  });
  if (isPending) return <p role="status" className="text-verde-suave">Carregando…</p>;
  if (isError || !data) {
    return (
      <p role="alert" className="text-erro">
        Não foi possível carregar a confirmação de presença.
      </p>
    );
  }
  return <Formulario token={token} dados={data} />;
}

function Formulario({ token, dados }: { token: string; dados: RsvpGrupo }) {
  const queryClient = useQueryClient();
  const [escolhas, setEscolhas] = useState<Record<number, Escolha>>(() =>
    Object.fromEntries(
      dados.convidados.map((c) => [c.id, {
          rsvp: opcao(c.rsvp),
          rsvpFesta: opcao(c.rsvpFesta),
          acompanhanteRsvp: opcao(c.acompanhanteRsvp),
          acompanhante: c.acompanhanteNome ?? '',
        }]),
    ),
  );
  const [enviado, setEnviado] = useState(false);
  const enviar = useMutation({
    mutationFn: (respostas: object[]) => api.put<RsvpGrupo>(`/convite/${encodeURIComponent(token)}/rsvp`, { respostas }),
    onSuccess: (novo) => {
      setEnviado(true);
      queryClient.setQueryData(rsvpQueryKey(token), novo);
    },
  });
  const todos = dados.convidados.every((c) => {
    const esc = escolhas[c.id]!;
    return esc.rsvp && (!perguntaFesta(c, esc) || esc.rsvpFesta) && (!perguntaAcompanhante(c, esc) || esc.acompanhanteRsvp);
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!todos) return;
    enviar.mutate(
      dados.convidados.map((c) => {
        const esc = escolhas[c.id]!;
        return {
          convidadoId: c.id,
          rsvp: esc.rsvp,
          ...(perguntaFesta(c, esc) ? { rsvpFesta: esc.rsvpFesta } : {}),
          ...(perguntaAcompanhante(c, esc)
            ? {
                acompanhanteRsvp: esc.acompanhanteRsvp,
                acompanhanteNome: esc.acompanhanteRsvp === 'vai' ? esc.acompanhante.trim() || null : null,
              }
            : {}),
        };
      }),
    );
  }

  const escolher = (id: number, parcial: Partial<Escolha>) => {
    setEnviado(false);
    enviar.reset();
    setEscolhas((e) => ({ ...e, [id]: { ...e[id]!, ...parcial } }));
  };

  if (dados.bloqueado) {
    return (
      <div className="max-w-xl">
        <p role="status" className="text-lg text-verde">
          O prazo para confirmar presença terminou em {formatDataExtenso(dados.prazo)}. Se precisar mudar algo, fale com a gente.
        </p>
        <ul className="mt-8 border-t border-folha-escuro">
          {dados.convidados.map((c) => (
            <li key={c.id} className="border-b border-folha-escuro py-4">
              {c.nome}: {textoResposta(c.rsvp)}
              {c.festa && c.rsvp === 'vai' && <> · festa: {textoResposta(c.rsvpFesta)}</>}
              {c.acompanhantePermitido && c.rsvp === 'vai' && <> · acompanhante: {textoResposta(c.acompanhanteRsvp)}</>}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} aria-label="Confirmar presença" className="max-w-2xl">
      <p className="text-lg text-verde-suave">Responda até {formatDataExtenso(dados.prazo)}.</p>
      <div className="mt-8 border-t border-folha-escuro">
        {dados.convidados.map((c) => {
          const esc = escolhas[c.id]!;
          return (
            <fieldset key={c.id} className="border-b border-folha-escuro py-8">
              <legend className="float-left w-full font-caslon text-2xl text-verde">{c.nome}</legend>
              {c.festa && <p className="clear-both pt-5 text-sm font-medium text-verde-suave">Cerimônia</p>}
              <Opcoes rotulo="Cerimônia" nome={`rsvp-${c.id}`} valor={esc.rsvp} onChange={(v) => escolher(c.id, { rsvp: v })} />
              {perguntaFesta(c, esc) && (
                <>
                  <p className="pt-6 text-sm font-medium text-verde-suave">Festa</p>
                  <Opcoes rotulo="Festa" nome={`rsvp-festa-${c.id}`} valor={esc.rsvpFesta} onChange={(v) => escolher(c.id, { rsvpFesta: v })} />
                </>
              )}
              {perguntaAcompanhante(c, esc) && (
                <>
                  <p className="pt-6 text-sm font-medium text-verde-suave">Seu acompanhante</p>
                  <Opcoes
                    rotulo="Acompanhante"
                    nome={`rsvp-acompanhante-${c.id}`}
                    valor={esc.acompanhanteRsvp}
                    rotulos={['Vai', 'Não vai']}
                    onChange={(v) => escolher(c.id, { acompanhanteRsvp: v })}
                  />
                </>
              )}
              {perguntaAcompanhante(c, esc) && esc.acompanhanteRsvp === 'vai' && (
                <label className="mt-6 block sm:max-w-sm">
                  <span className="text-sm font-medium text-verde-suave">Nome do seu acompanhante (opcional)</span>
                  <input maxLength={80} value={esc.acompanhante} onChange={(e) => escolher(c.id, { acompanhante: e.target.value })} className="campo" />
                </label>
              )}
            </fieldset>
          );
        })}
      </div>
      {enviar.isError && (
        <p role="alert" className="mt-6 text-erro">
          {enviar.error instanceof ApiError && enviar.error.code === 'RSVP_ENCERRADO'
            ? 'O prazo para confirmar presença terminou.'
            : 'Não foi possível enviar agora. Tente de novo.'}
        </p>
      )}
      {enviado && (
        <p role="status" className="mt-6 bg-vela-claro px-5 py-4 text-verde">
          Obrigado! Sua resposta foi registrada. Você pode mudar até o prazo.
        </p>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" disabled={!todos || enviar.isPending} className="botao px-10">
          {enviar.isPending ? 'Enviando…' : 'Confirmar'}
        </button>
        {!todos && <p className="text-sm text-verde-suave">Responda por cada pessoa.</p>}
      </div>
    </form>
  );
}

interface OpcoesProps {
  rotulo: string;
  nome: string;
  valor: Opcao;
  onChange: (v: 'vai' | 'nao_vai') => void;
  rotulos?: [string, string];
}

function Opcoes({ rotulo, nome, valor, onChange, rotulos = ['Vou', 'Não vou'] }: OpcoesProps) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="clear-both grid grid-cols-2 gap-3 pt-3 sm:max-w-sm">
      {(
        [
          ['vai', rotulos[0]],
          ['nao_vai', rotulos[1]],
        ] as const
      ).map(([v, label]) => (
        <label
          key={v}
          className={`flex min-h-12 cursor-pointer items-center justify-center rounded-botao border px-4 py-3 font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-verde ${
            valor === v ? 'border-verde bg-verde text-linho' : 'border-folha-escuro text-verde hover:border-verde'
          }`}
        >
          <input type="radio" name={nome} value={v} checked={valor === v} onChange={() => onChange(v)} className="sr-only" />
          {label}
        </label>
      ))}
    </div>
  );
}
