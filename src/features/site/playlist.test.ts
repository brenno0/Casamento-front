import { urlPlayer } from './playlist';

describe('urlPlayer', () => {
  it.each([
    ['https://open.spotify.com/playlist/37i9dQZF1DX0XUsuxWHRQd?si=abc', 'https://open.spotify.com/embed/playlist/37i9dQZF1DX0XUsuxWHRQd'],
    ['https://open.spotify.com/intl-pt/album/4aawyAB9vmqN3uQ7FjRGTy', 'https://open.spotify.com/embed/album/4aawyAB9vmqN3uQ7FjRGTy'],
    ['https://www.youtube.com/playlist?list=PL123abc', 'https://www.youtube-nocookie.com/embed/videoseries?list=PL123abc'],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
  ])('%s → player', (link, esperado) => {
    expect(urlPlayer(link)).toBe(esperado);
  });

  it.each(['', 'nada', 'https://open.spotify.com/', 'https://www.youtube.com/'])('%s → null', (link) => {
    expect(urlPlayer(link)).toBeNull();
  });
});
