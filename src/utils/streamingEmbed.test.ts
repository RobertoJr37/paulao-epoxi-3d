import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseStreamingUrl } from './streamingEmbed.ts';

describe('parseStreamingUrl', () => {
  it('handles raw <iframe> code', () => {
    const rawIframe = '<iframe style="border-radius:12px" src="https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT" width="100%" height="152" frameBorder="0" allowfullscreen=""></iframe>';
    const res = parseStreamingUrl(rawIframe);
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'Spotify');
    assert.equal(res.src, 'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT');
    assert.equal(res.height, 152);
  });

  it('handles Spotify track URL', () => {
    const res = parseStreamingUrl('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc123xyz');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'Spotify');
    assert.equal(res.src, 'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator&theme=0');
    assert.equal(res.height, 80);
  });

  it('handles Spotify playlist URL', () => {
    const res = parseStreamingUrl('https://open.spotify.com/playlist/37i9dQZF1DXdLEN7aqioXM');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'Spotify');
    assert.equal(res.src, 'https://open.spotify.com/embed/playlist/37i9dQZF1DXdLEN7aqioXM?utm_source=generator&theme=0');
    assert.equal(res.height, 152);
  });

  it('handles Spotify URI format', () => {
    const res = parseStreamingUrl('spotify:track:4cOdK2wGLETKBW3PvgPWqT');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'Spotify');
    assert.equal(res.height, 80);
  });

  it('handles YouTube standard watch URL', () => {
    const res = parseStreamingUrl('https://www.youtube.com/watch?v=4xDzrJKXOOY&t=10s');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'YouTube');
    assert.equal(res.src, 'https://www.youtube.com/embed/4xDzrJKXOOY');
    assert.equal(res.height, 152);
  });

  it('handles YouTube short youtu.be URL', () => {
    const res = parseStreamingUrl('https://youtu.be/4xDzrJKXOOY');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'YouTube');
    assert.equal(res.src, 'https://www.youtube.com/embed/4xDzrJKXOOY');
    assert.equal(res.height, 152);
  });

  it('handles YouTube Music URL', () => {
    const res = parseStreamingUrl('https://music.youtube.com/watch?v=4xDzrJKXOOY');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'YouTube Music');
    assert.equal(res.src, 'https://www.youtube.com/embed/4xDzrJKXOOY');
    assert.equal(res.height, 152);
  });

  it('handles YouTube playlist URL without videoId', () => {
    const res = parseStreamingUrl('https://www.youtube.com/playlist?list=PL1234567890');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'YouTube');
    assert.equal(res.src, 'https://www.youtube.com/embed/videoseries?list=PL1234567890');
    assert.equal(res.height, 152);
  });

  it('handles Amazon Music album URL', () => {
    const res = parseStreamingUrl('https://music.amazon.com.br/albums/B09V7N8W47');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'Amazon Music');
    assert.equal(res.src, 'https://music.amazon.com.br/embed/B09V7N8W47/');
    assert.equal(res.height, 152);
  });

  it('handles Deezer track URL', () => {
    const res = parseStreamingUrl('https://www.deezer.com/br/track/3135556');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'Deezer');
    assert.equal(res.src, 'https://widget.deezer.com/widget/dark/track/3135556');
    assert.equal(res.height, 152);
  });

  it('handles SoundCloud URL', () => {
    const url = 'https://soundcloud.com/user/my-cool-track';
    const res = parseStreamingUrl(url);
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'SoundCloud');
    assert.ok(res.src.includes('w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fuser%2Fmy-cool-track'));
    assert.equal(res.height, 152);
  });

  it('handles Apple Music URL', () => {
    const res = parseStreamingUrl('https://music.apple.com/br/album/after-hours/1499378108');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'Apple Music');
    assert.equal(res.src, 'https://embed.music.apple.com/br/album/after-hours/1499378108');
    assert.equal(res.height, 152);
  });

  it('handles Tidal track URL', () => {
    const res = parseStreamingUrl('https://tidal.com/browse/track/12345678');
    assert.ok(res);
    assert.equal(res.kind, 'iframe');
    assert.equal(res.provider, 'Tidal');
    assert.equal(res.src, 'https://embed.tidal.com/tracks/12345678');
    assert.equal(res.height, 152);
  });

  it('handles Direct Audio URL (.mp3)', () => {
    const res = parseStreamingUrl('https://stream.radioparadise.com/mp3-128');
    // If it has .mp3
    const resMp3 = parseStreamingUrl('https://cdn.example.com/audio/jobsite-groove.mp3?token=123');
    assert.ok(resMp3);
    assert.equal(resMp3.kind, 'audio');
    assert.equal(resMp3.provider, 'Áudio Direto');
    assert.equal(resMp3.src, 'https://cdn.example.com/audio/jobsite-groove.mp3?token=123');
  });

  it('returns null on invalid input', () => {
    assert.equal(parseStreamingUrl(''), null);
    assert.equal(parseStreamingUrl('random text that is not a url'), null);
    assert.equal(parseStreamingUrl('https://google.com'), null);
  });
});
