import { fireEvent, render, screen } from '@testing-library/react';
import { Playlist } from './Playlist';
import { formatarTempo } from './tempo';

const musicas = [
  { id: 1, titulo: 'Entrada', url: '/api/publico/audios/1' },
  { id: 2, titulo: 'Valsa', url: '/api/publico/audios/2' },
];

beforeEach(() => {
  sessionStorage.clear();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
});

describe('Playlist', () => {
  it('pergunta antes de tocar; "Tocar música" dá o play e não pergunta de novo na sessão', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const { unmount } = render(<Playlist musicas={musicas} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tocar música' }));
    expect(play).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    unmount();
    render(<Playlist musicas={musicas} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('"Agora não" fecha sem tocar', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    render(<Playlist musicas={musicas} />);
    fireEvent.click(screen.getByRole('button', { name: 'Agora não' }));
    expect(play).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('avança, volta dando a volta na lista e segue para a próxima ao terminar', () => {
    sessionStorage.setItem('musica-perguntada', '1');
    const { container } = render(<Playlist musicas={musicas} />);
    fireEvent.click(screen.getByRole('button', { name: 'Música anterior' }));
    expect(screen.getByText('Valsa')).toBeInTheDocument();

    fireEvent.ended(container.querySelector('audio')!);
    expect(container.querySelector('audio')).toHaveAttribute('src', '/api/publico/audios/1');
  });

  it('pausar chama pause; os eventos do áudio trocam o botão', () => {
    sessionStorage.setItem('musica-perguntada', '1');
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const { container } = render(<Playlist musicas={musicas.slice(0, 1)} />);
    fireEvent.play(container.querySelector('audio')!);
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(pause).toHaveBeenCalled();
    fireEvent.pause(container.querySelector('audio')!);
    expect(screen.getByRole('button', { name: 'Tocar' })).toBeInTheDocument();
  });

  it('silenciar liga o mudo do áudio', () => {
    sessionStorage.setItem('musica-perguntada', '1');
    const { container } = render(<Playlist musicas={musicas} />);
    fireEvent.click(screen.getByRole('button', { name: 'Silenciar' }));
    expect(container.querySelector('audio')!.muted).toBe(true);
  });

  it('formata o tempo em m:ss', () => {
    expect([formatarTempo(0), formatarTempo(75.4), formatarTempo(NaN)]).toEqual(['0:00', '1:15', '0:00']);
  });
});
