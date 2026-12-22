import { useId, useState } from 'react';
import { ApiError } from '../lib/api';
import { enviarArquivo, type ArquivoEnviado } from '../lib/upload';

const MENSAGENS: Record<string, string> = {
  ARQUIVO_GRANDE: 'Arquivo grande demais.',
  TIPO_NAO_SUPORTADO: 'Tipo de arquivo não aceito.',
};

/**
 * Input de arquivo que envia na hora e devolve o arquivo salvo.
 * `multiplo`: envia um por vez, na ordem escolhida, esperando `onEnviado` de cada um.
 */
export function FileUpload({
  label,
  accept = 'application/pdf,image/jpeg,image/png,image/webp',
  onEnviado,
  caminho,
  multiplo = false,
}: {
  label: string;
  accept?: string;
  onEnviado: (arquivo: ArquivoEnviado) => void | Promise<unknown>;
  caminho?: string;
  multiplo?: boolean;
}) {
  const id = useId();
  const [estado, setEstado] = useState<'ocioso' | 'enviando'>('ocioso');
  const [erro, setErro] = useState<string | null>(null);

  async function onChange(files: File[]) {
    if (files.length === 0) return;
    setErro(null);
    setEstado('enviando');
    const falhas: string[] = [];
    for (const file of files) {
      try {
        await onEnviado(await enviarArquivo(file, caminho));
      } catch (e) {
        const motivo = e instanceof ApiError ? (MENSAGENS[e.code] ?? 'Não foi possível enviar o arquivo.') : 'Não foi possível enviar o arquivo.';
        falhas.push(files.length > 1 ? `${file.name}: ${motivo}` : motivo);
      }
    }
    setErro(falhas.length > 0 ? falhas.join(' ') : null);
    setEstado('ocioso');
  }

  return (
    <div>
      <label htmlFor={id} className="text-sm text-grafite-suave">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiplo}
        disabled={estado === 'enviando'}
        onChange={(e) => {
          void onChange(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
        className="mt-1 block w-full text-sm file:mr-3 file:rounded-botao file:border-0 file:bg-pessego-claro file:px-4 file:py-1 file:text-grafite"
      />
      {estado === 'enviando' && (
        <p role="status" className="mt-1 text-sm text-grafite-suave">
          Enviando…
        </p>
      )}
      {erro && (
        <p role="alert" className="mt-1 text-sm text-erro">
          {erro}
        </p>
      )}
    </div>
  );
}
