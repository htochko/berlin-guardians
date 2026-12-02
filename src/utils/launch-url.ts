// src/utils/game-launch-url.ts

export interface GameLaunchUrlOptions {
  readonly gameUrl?: string | null;
  readonly token: string;
  readonly fallbackUrl?: string;
}

/**
 * Builds a game launch URL containing the issued JWT token,
 * falling back to the home page when no external game URL exists.
 */
export function buildGameLaunchUrl({
  gameUrl,
  token,
  fallbackUrl = './',
}: GameLaunchUrlOptions): string {
  const rawTarget = gameUrl && gameUrl.trim().length > 0 ? gameUrl.trim() : fallbackUrl;

  try {
    const base = typeof window !== 'undefined' ? window.location.href : 'https://localhost/';
    const url = new URL(rawTarget, base);
    url.searchParams.set('token', token);
    return url.toString();
  } catch {
    const separator = rawTarget.includes('?') ? '&' : '?';
    return `${rawTarget}${separator}token=${encodeURIComponent(token)}`;
  }
}
