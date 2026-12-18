/**
 * Conversor Universal de Links de Streaming para a Caixinha de Som Bluetooth
 * 
 * Suporta múltiplos serviços de streaming musical, podcasts e áudio direto:
 * 1. Código <iframe> colado (Universal: Bandcamp, Mixcloud, etc.)
 * 2. Spotify (música, álbum, playlist, podcast)
 * 3. YouTube & YouTube Music (vídeo ou playlist)
 * 4. Amazon Music (álbuns, playlists, faixas)
 * 5. Deezer (música, álbum, playlist)
 * 6. SoundCloud (música ou playlist)
 * 7. Apple Music (álbum, playlist, música)
 * 8. Tidal (música, álbum, playlist)
 * 9. Links Diretos de Áudio / Web Rádio (.mp3, .ogg, .wav, .aac, .m4a)
 */

export type StreamingKind = 'iframe' | 'audio';

export interface StreamingEmbedResult {
  provider: string;
  kind: StreamingKind;
  src: string;
  height: number;
  rawInput: string;
  title?: string;
}

export interface StreamingPreset {
  id: string;
  provider: string;
  title: string;
  subtitle: string;
  url: string;
}

export const STREAMING_JOBSITE_PRESETS: StreamingPreset[] = [
  {
    id: 'lofi-obra',
    provider: 'Spotify',
    title: 'Lo-Fi Trabalho & Foco',
    subtitle: 'Batidas relaxantes e concentração',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DXdLEN7aqioXM',
  },
  {
    id: 'rock-obra',
    provider: 'Spotify',
    title: 'Rock de Canteiro',
    subtitle: 'Clássicos do rock e energia pura',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DWXRqgorJj26U',
  },
  {
    id: 'synthwave-yt',
    provider: 'YouTube',
    title: 'Synthwave & Retrowave',
    subtitle: 'Batidas 80s eletrônicas para obra',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
  },
  {
    id: 'brasil-cafe',
    provider: 'Spotify',
    title: 'Café Brasil & MPB',
    subtitle: 'Bossa nova e MPB suave',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DX4j0AJuY5XyW',
  },
];

export function parseStreamingUrl(rawInput: string): StreamingEmbedResult | null {
  const input = (rawInput || '').trim();
  if (!input) return null;

  // =========================================================================
  // 1. Código <iframe ...> colado (Universal: Bandcamp, Mixcloud, etc.)
  // =========================================================================
  if (/<iframe[\s\S]*?src=["'](https?:\/\/[^"']+)["']/i.test(input)) {
    const match = input.match(/<iframe[\s\S]*?src=["'](https?:\/\/[^"']+)["']/i);
    if (match && match[1]) {
      const src = match[1];
      // Tenta identificar se o embed é de algum serviço conhecido
      let detectedProvider = 'Embed';
      if (/spotify\.com/i.test(src)) detectedProvider = 'Spotify';
      else if (/youtube\.com|youtu\.be/i.test(src)) detectedProvider = 'YouTube';
      else if (/deezer\.com/i.test(src)) detectedProvider = 'Deezer';
      else if (/soundcloud\.com/i.test(src)) detectedProvider = 'SoundCloud';
      else if (/apple\.com/i.test(src)) detectedProvider = 'Apple Music';
      else if (/tidal\.com/i.test(src)) detectedProvider = 'Tidal';
      else if (/amazon\./i.test(src)) detectedProvider = 'Amazon Music';
      else if (/bandcamp\.com/i.test(src)) detectedProvider = 'Bandcamp';

      return {
        provider: detectedProvider,
        kind: 'iframe',
        src,
        height: 152,
        rawInput: input,
      };
    }
  }

  // =========================================================================
  // 2. Link Direto de Áudio / Web Rádio (.mp3, .ogg, .wav, .aac, .m4a)
  // =========================================================================
  const directAudioRegex = /\.(mp3|ogg|wav|aac|m4a)($|\?)/i;
  if (directAudioRegex.test(input) || /^https?:\/\/.*\/stream($|\?|\/)/i.test(input)) {
    let cleanUrl = input;
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = 'https://' + cleanUrl;
    }
    return {
      provider: 'Áudio Direto',
      kind: 'audio',
      src: cleanUrl,
      height: 54,
      rawInput: input,
    };
  }

  // =========================================================================
  // 3. Spotify URI (ex: spotify:track:4cOdK2wGLETKBW3PvgPWqT)
  // =========================================================================
  if (input.startsWith('spotify:')) {
    const parts = input.split(':');
    if (parts.length >= 3) {
      const type = parts[1].toLowerCase();
      const id = parts[2].split('?')[0];
      if (/^[a-zA-Z0-9]+$/.test(id)) {
        const isTrack = type === 'track';
        return {
          provider: 'Spotify',
          kind: 'iframe',
          src: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
          height: isTrack ? 80 : 152,
          rawInput: input,
        };
      }
    }
  }

  // Normaliza URL se não tiver protocolo
  let normalized = input;
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = 'https://' + normalized;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(normalized);
  } catch {
    return null;
  }

  const hostname = parsedUrl.hostname.toLowerCase();
  let pathname = parsedUrl.pathname;

  // =========================================================================
  // 4. Spotify (open.spotify.com ou play.spotify.com)
  // =========================================================================
  if (hostname.endsWith('spotify.com')) {
    // Remove prefixos de idioma (ex: /intl-pt/)
    pathname = pathname.replace(/^\/intl-[a-z0-9_-]+\//i, '/');
    if (pathname.startsWith('/embed/')) {
      pathname = pathname.replace(/^\/embed\//, '/');
    }

    const match = pathname.match(/^\/(track|playlist|album|episode|show|artist)\/([a-zA-Z0-9]+)/i);
    if (match) {
      const type = match[1].toLowerCase();
      const id = match[2];
      const isTrack = type === 'track';
      return {
        provider: 'Spotify',
        kind: 'iframe',
        src: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
        height: isTrack ? 80 : 152,
        rawInput: input,
      };
    }
  }

  // =========================================================================
  // 5. YouTube / YouTube Music (youtube.com, youtu.be, music.youtube.com)
  // =========================================================================
  const isYouTubeMusic = hostname === 'music.youtube.com';
  const isYouTube = hostname.endsWith('youtube.com') || hostname === 'youtu.be';

  if (isYouTube) {
    const providerName = isYouTubeMusic ? 'YouTube Music' : 'YouTube';

    // 5a. youtu.be/ID
    if (hostname === 'youtu.be') {
      const videoId = pathname.replace(/^\//, '').split('/')[0].split('?')[0];
      if (videoId && /^[a-zA-Z0-9_-]+$/.test(videoId)) {
        return {
          provider: providerName,
          kind: 'iframe',
          src: `https://www.youtube.com/embed/${videoId}`,
          height: 152,
          rawInput: input,
        };
      }
    }

    // 5b. /embed/ID
    if (pathname.startsWith('/embed/')) {
      const videoId = pathname.replace(/^\/embed\//, '').split('/')[0].split('?')[0];
      if (videoId && /^[a-zA-Z0-9_-]+$/.test(videoId)) {
        return {
          provider: providerName,
          kind: 'iframe',
          src: `https://www.youtube.com/embed/${videoId}`,
          height: 152,
          rawInput: input,
        };
      }
    }

    // 5c. /shorts/ID
    if (pathname.startsWith('/shorts/')) {
      const videoId = pathname.replace(/^\/shorts\//, '').split('/')[0].split('?')[0];
      if (videoId && /^[a-zA-Z0-9_-]+$/.test(videoId)) {
        return {
          provider: providerName,
          kind: 'iframe',
          src: `https://www.youtube.com/embed/${videoId}`,
          height: 152,
          rawInput: input,
        };
      }
    }

    // 5d. Com parâmetro 'v' (vídeo padrão)
    const vParam = parsedUrl.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]+$/.test(vParam)) {
      return {
        provider: providerName,
        kind: 'iframe',
        src: `https://www.youtube.com/embed/${vParam}`,
        height: 152,
        rawInput: input,
      };
    }

    // 5e. Apenas playlist (parâmetro 'list' sem 'v' ou /playlist?list=ID)
    const listParam = parsedUrl.searchParams.get('list');
    if (listParam && /^[a-zA-Z0-9_-]+$/.test(listParam)) {
      return {
        provider: providerName,
        kind: 'iframe',
        src: `https://www.youtube.com/embed/videoseries?list=${listParam}`,
        height: 152,
        rawInput: input,
      };
    }
  }

  // =========================================================================
  // 6. Amazon Music (music.amazon.com, music.amazon.com.br, etc.)
  // =========================================================================
  if (/\bmusic\.amazon\.[a-z.]+/i.test(hostname)) {
    const match = pathname.match(/\/(albums|playlists|tracks)\/([a-zA-Z0-9_-]+)/i);
    if (match) {
      const id = match[2];
      return {
        provider: 'Amazon Music',
        kind: 'iframe',
        src: `https://${hostname}/embed/${id}/`,
        height: 152,
        rawInput: input,
      };
    } else {
      // Fallback: extrai último segmento do path se contiver /embed/ ou id alfanumérico
      const segments = pathname.split('/').filter(Boolean);
      const lastSeg = segments[segments.length - 1];
      if (lastSeg && /^[a-zA-Z0-9_-]{5,}$/.test(lastSeg)) {
        return {
          provider: 'Amazon Music',
          kind: 'iframe',
          src: `https://${hostname}/embed/${lastSeg}/`,
          height: 152,
          rawInput: input,
        };
      }
    }
  }

  // =========================================================================
  // 7. Deezer (deezer.com/.../(track|album|playlist)/ID)
  // =========================================================================
  if (hostname.endsWith('deezer.com')) {
    const match = pathname.match(/(?:[a-z]{2}\/)?(track|album|playlist)\/([0-9a-zA-Z]+)/i);
    if (match) {
      const type = match[1].toLowerCase();
      const id = match[2];
      return {
        provider: 'Deezer',
        kind: 'iframe',
        src: `https://widget.deezer.com/widget/dark/${type}/${id}`,
        height: 152,
        rawInput: input,
      };
    }
  }

  // =========================================================================
  // 8. SoundCloud (soundcloud.com/...)
  // =========================================================================
  if (hostname.endsWith('soundcloud.com')) {
    return {
      provider: 'SoundCloud',
      kind: 'iframe',
      src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(input)}&color=%2338bdf8&visual=false`,
      height: 152,
      rawInput: input,
    };
  }

  // =========================================================================
  // 9. Apple Music (music.apple.com/...)
  // =========================================================================
  if (hostname === 'music.apple.com' || hostname.endsWith('.music.apple.com')) {
    const embedSrc = normalized.replace(/:\/\/music\.apple\.com/i, '://embed.music.apple.com');
    return {
      provider: 'Apple Music',
      kind: 'iframe',
      src: embedSrc,
      height: 152,
      rawInput: input,
    };
  }

  // =========================================================================
  // 10. Tidal (tidal.com/.../(track|album|playlist)/ID)
  // =========================================================================
  if (hostname.endsWith('tidal.com')) {
    const match = pathname.match(/(?:browse\/)?(track|album|playlist)\/([0-9a-zA-Z-]+)/i);
    if (match) {
      const type = match[1].toLowerCase();
      const id = match[2];
      const typePlural = type === 'track' ? 'tracks' : type === 'album' ? 'albums' : 'playlists';
      return {
        provider: 'Tidal',
        kind: 'iframe',
        src: `https://embed.tidal.com/${typePlural}/${id}`,
        height: 152,
        rawInput: input,
      };
    }
  }

  return null;
}
