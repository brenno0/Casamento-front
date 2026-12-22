import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { erro, json, mockFetch, renderRoute } from '../../test/renderRoute';
import type { DesafioPainel } from './album';

const desafio = (fotos: DesafioPainel['fotos'] = []): DesafioPainel => ({
  id: 1,
  codigo: 'abc123',
  titulo: 'Selfie com os noivos',
  descricao: 'Vale careta',
  ordem: 1,
  ativo: true,
  fotos,
});

const foto = { id: 7, fotoUrl: '/api/publico/fotos/9', autorNome: 'Tia Rosa', criadoEm: '2027-07-17T22:00:00Z' };

describe('álbum: página do QR code', () => {
  it('envia a foto com o nome e mostra no desafio', async () => {
    let fotos: DesafioPainel['fotos'] = [];
    const fetchMock = mockFetch({
      rotas: ({ method, path }) => {
        if (path === '/publico/desafios/abc123' && method === 'GET') return json(desafio(fotos));
        if (path === '/publico/desafios/abc123/fotos' && method === 'POST') {
          fotos = [foto];
          return json(foto, 201);
        }
        return undefined;
      },
    });
    renderRoute('/desafio/abc123');
    expect(await screen.findByRole('heading', { name: 'Selfie com os noivos' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Seu nome/), { target: { value: 'Tia Rosa' } });
    const arquivo = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText('Tirar foto'), { target: { files: [arquivo] } });

    expect(await screen.findByText(/Foto enviada/)).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'Foto de Tia Rosa' })).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, i]) => i?.method === 'POST');
    expect(String(post![0])).toContain('autorNome=Tia+Rosa');
  });

  it('código desconhecido mostra aviso', async () => {
    mockFetch({ rotas: ({ path }) => (path.startsWith('/publico/desafios/') ? erro(404, 'DESAFIO_NOT_FOUND') : undefined) });
    renderRoute('/desafio/zzz');
    expect(await screen.findByRole('alert')).toHaveTextContent('não leva a um desafio ativo');
  });
});

describe('álbum: painel', () => {
  it('cria desafio e mostra o QR code dele', async () => {
    let lista: DesafioPainel[] = [];
    mockFetch({
      logado: true,
      rotas: ({ method, path, body }) => {
        if (path === '/painel/desafios' && method === 'GET') return json(lista);
        if (path === '/painel/desafios' && method === 'POST') {
          lista = [{ ...desafio(), ...(body as object) }];
          return json({ id: 1 }, 201);
        }
        return undefined;
      },
    });
    renderRoute('/painel/album');
    const form = await screen.findByRole('form', { name: 'Novo desafio' });
    fireEvent.change(within(form).getByLabelText('Novo desafio'), { target: { value: 'Brinde da mesa' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Criar' }));

    const item = await screen.findByRole('listitem', { name: 'Brinde da mesa' });
    expect(within(item).getByRole('img', { name: /QR code para .*\/desafio\/abc123/ })).toBeInTheDocument();
  });
});
