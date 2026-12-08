import { fireEvent, render, screen } from '@testing-library/react';
import { Playlist } from './Playlist';

const musicas = [
  { id: 1, titulo: 'Entrada', url: '/api/publico/audios/1' },
  { id: 2, titulo: 'Valsa', url: '/api/publico/audios/2' },
];

describe('Playlist', () => {
  it('avança, volta dando a volta na lista e segue para a próxima ao terminar', () => {
    const { container } = render(<Playlist musicas={musicas} />);
    expect(screen.getByText('Entrada')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Música anterior' }));
    expect(screen.getByText('Valsa')).toBeInTheDocument();

    fireEvent.ended(container.querySelector('audio')!);
    expect(screen.getByText('Entrada')).toBeInTheDocument();
    expect(container.querySelector('audio')).toHaveAttribute('src', '/api/publico/audios/1');
  });

  it('tocar chama play; o evento de play troca o botão para pausar', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const { container } = render(<Playlist musicas={musicas.slice(0, 1)} />);
    expect(screen.queryByRole('button', { name: 'Próxima música' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tocar' }));
    expect(play).toHaveBeenCalled();
    fireEvent.play(container.querySelector('audio')!);
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument();
  });
});
