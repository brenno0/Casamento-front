import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { BotaoSegurar } from '../painel/BotaoSegurar';
import { useAtualizarConfig, useSitePainel } from '../site-admin/useSiteAdmin';
import { Esqueleto } from '../painel/Esqueleto';
import { Vazio } from '../painel/Vazio';
import { linkDesafio, type DesafioPainel } from './album';
import { GradeFotos } from './GradeFotos';
import { QrCode } from './QrCode';

const KEY = ['painel', 'desafios'] as const;
type Campos = Partial<Pick<DesafioPainel, 'titulo' | 'descricao' | 'ativo'>>;

function useDesafios() {
  const queryClient = useQueryClient();
  const recarregar = () => void queryClient.invalidateQueries({ queryKey: KEY });
  return {
    lista: useQuery({ queryKey: KEY, queryFn: () => api.get<DesafioPainel[]>('/painel/desafios') }),
    criar: useMutation({ mutationFn: (d: { titulo: string; descricao: string }) => api.post('/painel/desafios', d), onSuccess: recarregar }),
    atualizar: useMutation({ mutationFn: ({ id, ...d }: Campos & { id: number }) => api.put(`/painel/desafios/${id}`, d), onSuccess: recarregar }),
    excluir: useMutation({ mutationFn: (id: number) => api.del(`/painel/desafios/${id}`), onSuccess: recarregar }),
    excluirFoto: useMutation({ mutationFn: (id: number) => api.del(`/painel/desafios/fotos/${id}`), onSuccess: recarregar }),
  };
}

export function AlbumAdminPage() {
  const { lista, criar, atualizar, excluir, excluirFoto } = useDesafios();
  const desafios = lista.data ?? [];
  const ativos = desafios.filter((d) => d.ativo);

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Álbum</h1>
          <p className="mt-2 text-grafite-suave">
            Cada desafio vira um QR code para as mesas. As fotos publicam na hora em{' '}
            <a href="/album" target="_blank" rel="noreferrer" className="acao-link">
              /album
            </a>
            ; exclua aqui o que não deve ficar.
          </p>
        </div>
        <button type="button" onClick={() => window.print()} disabled={ativos.length === 0} className="acao-secundaria">
          Imprimir QR codes
        </button>
      </div>

      <MostrarNoSite />

      <NovoDesafio onCriar={(d) => criar.mutateAsync(d)} enviando={criar.isPending} />

      {lista.isPending && <Esqueleto className="mt-6" />}
      {lista.isError && (
        <p role="alert" className="mt-6 text-erro">
          Não foi possível carregar os desafios.
        </p>
      )}
      {lista.isSuccess && desafios.length === 0 && <Vazio className="mt-6">Nenhum desafio ainda.</Vazio>}

      <ul className="mt-6 space-y-4">
        {desafios.map((d) => (
          <li key={d.id} aria-label={d.titulo} className="cartao-painel">
            <div className="flex flex-wrap gap-6">
              <a href={linkDesafio(d.codigo)} target="_blank" rel="noreferrer" title="Abrir o desafio">
                <QrCode texto={linkDesafio(d.codigo)} className="size-32 text-grafite" />
              </a>
              <div className="min-w-60 flex-1 space-y-3">
                <label className="block">
                  <span className="rotulo">Desafio</span>
                  <input
                    defaultValue={d.titulo}
                    maxLength={120}
                    onBlur={(e) => e.target.value.trim() && e.target.value !== d.titulo && atualizar.mutate({ id: d.id, titulo: e.target.value })}
                    className="entrada"
                  />
                </label>
                <label className="block">
                  <span className="rotulo">Instruções</span>
                  <textarea
                    defaultValue={d.descricao}
                    maxLength={500}
                    rows={2}
                    onBlur={(e) => e.target.value !== d.descricao && atualizar.mutate({ id: d.id, descricao: e.target.value })}
                    className="entrada"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={d.ativo} onChange={(e) => atualizar.mutate({ id: d.id, ativo: e.target.checked })} />
                    Ativo
                  </label>
                  <span className="text-grafite-suave">
                    {d.fotos.length} {d.fotos.length === 1 ? 'foto' : 'fotos'}
                  </span>
                  <BotaoSegurar disabled={excluir.isPending} onConfirmar={() => excluir.mutate(d.id)} className="ml-auto min-h-8 px-3">
                    Excluir desafio
                  </BotaoSegurar>
                </div>
              </div>
            </div>
            {d.fotos.length > 0 && (
              <div className="mt-5">
                <GradeFotos
                  fotos={d.fotos}
                  acao={(f) => (
                    <BotaoSegurar
                      aria-label={`Excluir foto${f.autorNome ? ` de ${f.autorNome}` : ''}`}
                      disabled={excluirFoto.isPending}
                      onConfirmar={() => excluirFoto.mutate(f.id)}
                      className="absolute right-1 top-1 min-h-7 bg-white/90 px-2 text-xs"
                    >
                      Excluir
                    </BotaoSegurar>
                  )}
                />
              </div>
            )}
          </li>
        ))}
      </ul>

      <CartoesImpressao desafios={ativos} />
    </section>
  );
}

/** Liga a seção com as fotos dos desafios no site, depois do Como chegar. */
function MostrarNoSite() {
  const site = useSitePainel();
  const salvar = useAtualizarConfig();
  if (!site.data) return null;
  return (
    <label className="mt-4 flex items-center gap-2">
      <input
        type="checkbox"
        checked={site.data.config.mostrarAlbum}
        disabled={salvar.isPending}
        onChange={(e) => salvar.mutate({ mostrarAlbum: e.target.checked })}
      />
      Mostrar as fotos dos desafios no site (depois do Como chegar)
    </label>
  );
}

function NovoDesafio({ onCriar, enviando }: { onCriar: (d: { titulo: string; descricao: string }) => Promise<unknown>; enviando: boolean }) {
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!titulo.trim()) return;
    await onCriar({ titulo: titulo.trim(), descricao: descricao.trim() });
    setTitulo('');
    setDescricao('');
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} aria-label="Novo desafio" className="cartao-painel mt-6 grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
      <label className="block">
        <span className="rotulo">Novo desafio</span>
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} placeholder="Selfie com os noivos" className="entrada" />
      </label>
      <label className="block">
        <span className="rotulo">Instruções (opcional)</span>
        <input value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={500} placeholder="Vale careta!" className="entrada" />
      </label>
      <button type="submit" disabled={!titulo.trim() || enviando} className="acao">
        Criar
      </button>
    </form>
  );
}

/** Só aparece na impressão: um cartão por desafio ativo, dois por folha A4. */
function CartoesImpressao({ desafios }: { desafios: DesafioPainel[] }) {
  return (
    <div className="impressao-qr hidden print:block">
      {desafios.map((d) => (
        <article key={d.id} className="flex h-[13.5cm] break-inside-avoid flex-col items-center justify-center border-b border-dashed border-folha-escuro text-center text-verde">
          <img src="/images/aquarela/aliancas.webp" alt="" className="h-12 w-auto" />
          <p className="versalete mt-3 text-xs text-ocre">Desafio do álbum</p>
          <h2 className="mt-2 !font-display !text-4xl !font-normal text-verde">{d.titulo}</h2>
          {d.descricao && <p className="mt-2 max-w-md font-caslon text-base">{d.descricao}</p>}
          <QrCode texto={linkDesafio(d.codigo)} className="mt-5 size-[5.5cm] text-tinta" />
          <p className="mt-3 font-caslon text-sm">Aponte a câmera do celular, tire a foto e ela vai para o nosso álbum.</p>
        </article>
      ))}
    </div>
  );
}
