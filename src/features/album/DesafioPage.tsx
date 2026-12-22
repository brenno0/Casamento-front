import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ChangeEvent } from 'react';
import { Link, useParams } from 'react-router';
import { api, ApiError } from '../../lib/api';
import { enviarFotoDesafio, type Desafio } from './album';
import { GradeFotos } from './GradeFotos';
import { PaginaAlbum } from './PaginaAlbum';

const CHAVE_AUTOR = 'album-autor';

function lerAutor(): string {
  try {
    return localStorage.getItem(CHAVE_AUTOR) ?? '';
  } catch {
    return '';
  }
}

function mensagemErro(e: unknown): string {
  if (e instanceof ApiError && e.code === 'TIPO_NAO_SUPORTADO') return 'Esse arquivo não é uma foto que a gente consiga abrir. Tente outra.';
  if (e instanceof ApiError && e.code === 'ARQUIVO_GRANDE') return 'A foto ficou grande demais. Tente outra.';
  return 'Não foi possível enviar agora. Tente de novo.';
}

/** Destino do QR code da mesa: o convidado tira a foto do desafio e ela vai para o álbum. */
export function DesafioPage() {
  const { codigo = '' } = useParams();
  const queryClient = useQueryClient();
  const chave = ['publico', 'desafio', codigo] as const;
  const desafio = useQuery({ queryKey: chave, queryFn: () => api.get<Desafio>(`/publico/desafios/${encodeURIComponent(codigo)}`) });
  const [autor, setAutor] = useState(lerAutor);
  const enviar = useMutation({
    mutationFn: (arquivo: File) => enviarFotoDesafio(codigo, arquivo, autor),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: chave }),
  });

  function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    try {
      localStorage.setItem(CHAVE_AUTOR, autor.trim());
    } catch {
      // navegação privada: só não lembra o nome
    }
    enviar.mutate(arquivo);
  }

  if (desafio.isPending) return <PaginaAlbum titulo="Carregando…" />;
  if (desafio.isError) {
    return (
      <PaginaAlbum titulo="Desafio não encontrado">
        <p role="alert" className="text-lg text-verde-suave">
          Esse QR code não leva a um desafio ativo.
        </p>
        <Link to="/album" className="botao-pilula mt-8">
          Ver o álbum
        </Link>
      </PaginaAlbum>
    );
  }

  const d = desafio.data;
  return (
    <PaginaAlbum titulo={d.titulo} sobretitulo="Desafio do álbum">
      {d.descricao && <p className="whitespace-pre-line text-lg text-verde-suave">{d.descricao}</p>}
      <div className="cartao-convite mx-auto mt-10 max-w-md p-8 text-left">
        <label className="block">
          <span className="text-sm font-medium text-verde-suave">Seu nome (opcional)</span>
          <input maxLength={80} value={autor} onChange={(e) => setAutor(e.target.value)} className="campo" autoComplete="name" />
        </label>
        <label className={`botao mt-6 w-full cursor-pointer ${enviar.isPending ? 'pointer-events-none opacity-60' : ''}`}>
          <input type="file" accept="image/*" onChange={aoEscolher} disabled={enviar.isPending} className="sr-only" />
          {enviar.isPending ? 'Enviando…' : d.fotos.length > 0 || enviar.isSuccess ? 'Enviar outra foto' : 'Tirar foto'}
        </label>
        {enviar.isSuccess && (
          <p role="status" className="mt-4 text-verde">
            Foto enviada! Já está no álbum.
          </p>
        )}
        {enviar.isError && (
          <p role="alert" className="mt-4 text-erro">
            {mensagemErro(enviar.error)}
          </p>
        )}
      </div>
      {d.fotos.length > 0 && (
        <section aria-label="Fotos deste desafio" className="mt-14 text-left">
          <GradeFotos fotos={d.fotos} />
        </section>
      )}
      <Link to="/album" className="botao-pilula mt-12">
        Ver o álbum completo
      </Link>
    </PaginaAlbum>
  );
}
