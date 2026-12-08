/** Link de Spotify ou YouTube colado no painel → URL do player embutido; `null` se não reconhecer. */
export function urlPlayer(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (url.hostname === 'open.spotify.com') {
    const m = url.pathname.match(/\/(playlist|album|track|artist)\/([A-Za-z0-9]+)/);
    return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null;
  }
  const lista = url.searchParams.get('list');
  if (lista) return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(lista)}`;
  const video = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v');
  return video && /^[\w-]{6,}$/.test(video) ? `https://www.youtube-nocookie.com/embed/${video}` : null;
}
