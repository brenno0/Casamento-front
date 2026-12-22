import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { erro, json } from '../test/renderRoute';
import { FileUpload } from './FileUpload';

describe('FileUpload múltiplo', () => {
  it('envia um por vez na ordem e avisa qual falhou', async () => {
    let id = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        const nome = ((init.body as FormData).get('arquivo') as File).name;
        return nome === 'ruim.mp3' ? erro(415, 'TIPO_NAO_SUPORTADO') : json({ id: ++id, nomeOriginal: nome, mime: 'audio/mpeg', tamanhoBytes: 1 }, 201);
      }),
    );
    const enviados: string[] = [];
    render(<FileUpload label="Músicas" multiplo onEnviado={async (a) => void enviados.push(a.nomeOriginal)} />);
    const arquivos = ['a.mp3', 'ruim.mp3', 'b.mp3'].map((n) => new File(['x'], n, { type: 'audio/mpeg' }));
    fireEvent.change(screen.getByLabelText('Músicas'), { target: { files: arquivos } });

    await waitFor(() => expect(enviados).toEqual(['a.mp3', 'b.mp3']));
    expect(await screen.findByRole('alert')).toHaveTextContent('ruim.mp3: Tipo de arquivo não aceito.');
  });
});
