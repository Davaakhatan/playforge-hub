'use client';

import { useEffect, useState, useRef } from 'react';
import studio from '../../../../catalog/studio.json';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import type { GameEntry } from '@/types';
import { Button } from '@/components/ui/Button';
import { useLibrary } from '@/features/library/LibraryContext';
import { useAuth } from '@/features/auth/AuthContext';

const FREE_PLAY_LIMIT = 3;
const PLAY_COUNT_KEY = 'playforge_play_count';

interface GamePlayerProps {
  game: GameEntry;
}

export function GamePlayer({ game }: GamePlayerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [playCount, setPlayCount] = useState(0);
  const [showSignupPrompt, setShowSignupPrompt] = useState(false);
  const { recordPlay } = useLibrary();
  const { user, isLoading: authLoading } = useAuth();

  const recorded = useRef('');
  const [checked, setChecked] = useState(false);
  const studioGame = studio.find((entry) => entry.slug === game.slug);
  const builtIn = game.url === '/arcade/index.html#' + game.slug;
  const local = !!studioGame || builtIn;
  const query=useSearchParams()
  const source = game.slug==='emberbound'?'/ember/index.html?hub=1'+(query.has('race')?'&race=1&rival='+encodeURIComponent(query.get('rival')||''):''):
    studioGame?.url ||
    (builtIn
      ? '/arcade/index.html?game=' +
        encodeURIComponent(game.id) +
        '#' +
        game.slug
      : game.url);
  const playable = local || /^https:\/\//i.test(source);

  useEffect(() => {
    if (authLoading || !playable) return;
    const count = Number(localStorage.getItem(PLAY_COUNT_KEY)) || 0;
    const blocked =
      !user && count >= FREE_PLAY_LIMIT && recorded.current !== game.id;
    setShowSignupPrompt(blocked);
    setChecked(true);
    if (blocked || recorded.current === game.id) return;
    recorded.current = game.id;
    recordPlay(game.id);
    if (!user) {
      localStorage.setItem(PLAY_COUNT_KEY, String(count + 1));
      setPlayCount(count + 1);
    }

    // Track play count in database
    fetch(`/api/games/${game.id}/analytics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'play' }),
    }).catch(console.error);
  }, [game.id, authLoading, user, recordPlay, playable]);

  const toggleFullscreen = async () => {
    const gameContainer = document.getElementById('game-container');
    if (!gameContainer) return;
    if (!document.fullscreenEnabled) {
      setIsFullscreen((value) => !value);
      return;
    }

    if (!document.fullscreenElement) {
      await gameContainer.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  const handleIframeError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  if (!playable)
    return (
      <p role="alert" className="p-6">
        This game needs a secure launch URL.
      </p>
    );
  return (
    <div className="playScreen flex flex-col bg-black">
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 py-2">
        <div className="flex items-center gap-4">
          <Link
            href={`/games/${game.slug}`}
            className="flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path
                fillRule="evenodd"
                d="M7.72 12.53a.75.75 0 010-1.06l7.5-7.5a.75.75 0 111.06 1.06L9.31 12l6.97 6.97a.75.75 0 11-1.06 1.06l-7.5-7.5z"
                clipRule="evenodd"
              />
            </svg>
            Back
          </Link>
          <span className="text-sm font-medium text-white">{game.title}</span>
        </div>

        <div className="flex items-center gap-2">
          {!user && playCount > 0 && playCount < FREE_PLAY_LIMIT && (
            <span className="hidden sm:inline text-xs text-zinc-400">
              {FREE_PLAY_LIMIT - playCount} free{' '}
              {FREE_PLAY_LIMIT - playCount === 1 ? 'play' : 'plays'} left
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            aria-label="Toggle fullscreen"
            onClick={toggleFullscreen}
          >
            {isFullscreen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5"
              >
                <path
                  fillRule="evenodd"
                  d="M3.22 3.22a.75.75 0 011.06 0l3.97 3.97V4.5a.75.75 0 011.5 0V9a.75.75 0 01-.75.75H4.5a.75.75 0 010-1.5h2.69L3.22 4.28a.75.75 0 010-1.06zm17.56 0a.75.75 0 010 1.06l-3.97 3.97h2.69a.75.75 0 010 1.5H15a.75.75 0 01-.75-.75V4.5a.75.75 0 011.5 0v2.69l3.97-3.97a.75.75 0 011.06 0zM3.75 15a.75.75 0 01.75-.75H9a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-2.69l-3.97 3.97a.75.75 0 01-1.06-1.06l3.97-3.97H4.5a.75.75 0 01-.75-.75zm10.5 0a.75.75 0 01.75-.75h4.5a.75.75 0 010 1.5h-2.69l3.97 3.97a.75.75 0 11-1.06 1.06l-3.97-3.97v2.69a.75.75 0 01-1.5 0V15z"
                  clipRule="evenodd"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5"
              >
                <path
                  fillRule="evenodd"
                  d="M15 3.75a.75.75 0 01.75-.75h4.5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0V5.56l-3.97 3.97a.75.75 0 11-1.06-1.06l3.97-3.97h-2.69a.75.75 0 01-.75-.75zm-12 0A.75.75 0 013.75 3h4.5a.75.75 0 010 1.5H5.56l3.97 3.97a.75.75 0 01-1.06 1.06L4.5 5.56v2.69a.75.75 0 01-1.5 0v-4.5zm11.47 11.78a.75.75 0 111.06-1.06l3.97 3.97v-2.69a.75.75 0 011.5 0v4.5a.75.75 0 01-.75.75h-4.5a.75.75 0 010-1.5h2.69l-3.97-3.97zm-4.94-1.06a.75.75 0 010 1.06L5.56 19.5h2.69a.75.75 0 010 1.5h-4.5a.75.75 0 01-.75-.75v-4.5a.75.75 0 011.5 0v2.69l3.97-3.97a.75.75 0 011.06 0z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </Button>
        </div>
      </div>

      {/* Game Container - Full viewport minus header (or full screen in fullscreen mode) */}
      <div
        id="game-container"
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 flex items-center justify-center bg-black'
            : 'relative flex items-center justify-center bg-black'
        }
        style={{
          height: isFullscreen
            ? '100dvh'
            : 'calc(100dvh - 49px - var(--header-height, 76px))',
        }}
      >
        {isFullscreen && (
          <button
            className="absolute right-2 top-2 z-30 rounded-lg bg-black/80 px-3 py-2 text-white"
            onClick={toggleFullscreen}
          >
            Exit
          </button>
        )}
        {/* Only show loading when actually loading the game (not when showing signup prompt or error) */}
        {isLoading && !showSignupPrompt && !hasError && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black">
            <div className="flex flex-col items-center gap-4">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
              <p className="text-sm text-zinc-400">Loading game...</p>
            </div>
          </div>
        )}

        {!checked ? null : showSignupPrompt ? (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/95">
            <div className="flex max-w-md flex-col items-center gap-6 rounded-2xl bg-zinc-900 p-8 text-center">
              <div className="rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 p-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-10 w-10 text-white"
                >
                  <path
                    fillRule="evenodd"
                    d="M11.484 2.17a.75.75 0 011.032 0 11.209 11.209 0 007.877 3.08.75.75 0 01.722.515 12.74 12.74 0 01.635 3.985c0 5.942-4.064 10.933-9.563 12.348a.749.749 0 01-.374 0C6.314 20.683 2.25 15.692 2.25 9.75c0-1.39.223-2.73.635-3.985a.75.75 0 01.722-.516l.143.001c2.996 0 5.718-1.17 7.734-3.08zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zM12 15a.75.75 0 000 1.5h.007a.75.75 0 000-1.5H12z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">
                  Free Plays Used Up!
                </h3>
                <p className="mt-2 text-zinc-400">
                  You&apos;ve enjoyed {FREE_PLAY_LIMIT} free games. Sign up to
                  unlock unlimited plays and more features!
                </p>
              </div>
              <div className="flex w-full flex-col gap-3">
                <Link href="/register" className="w-full">
                  <Button size="lg" className="w-full">
                    Sign Up Free
                  </Button>
                </Link>
                <Link href="/login" className="w-full">
                  <Button variant="secondary" size="lg" className="w-full">
                    Already have an account? Sign In
                  </Button>
                </Link>
              </div>
              <p className="hidden sm:inline text-xs text-zinc-400">
                Unlimited games • Save progress • Achievements • Leaderboards
              </p>
              <Link
                href={`/games/${game.slug}`}
                className="text-xs text-zinc-600 hover:text-zinc-400"
              >
                ← Back to game page
              </Link>
            </div>
          </div>
        ) : hasError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="rounded-full bg-red-500/20 p-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-8 w-8 text-red-500"
                >
                  <path
                    fillRule="evenodd"
                    d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Failed to Load Game
                </h3>
                <p className="text-sm text-zinc-400">
                  There was an error loading the game. Please try again.
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setHasError(false);
                    setIsLoading(true);
                  }}
                >
                  Retry
                </Button>
                <Link href={`/games/${game.slug}`}>
                  <Button variant="ghost">Back to Game Page</Button>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <iframe
            src={source}
            title={game.title}
            className="border-0"
            style={{
              width: '100%',
              height: '100%',
              maxWidth: local
                ? '100%'
                : isFullscreen
                  ? 'calc(100vh * 16 / 9)'
                  : 'calc((100vh - 49px) * 16 / 9)',
              maxHeight: local ? '100%' : 'calc(100vw * 9 / 16)',
            }}
            referrerPolicy="no-referrer"
            sandbox={
              local
                ? 'allow-scripts allow-same-origin allow-pointer-lock'
                : 'allow-scripts allow-pointer-lock'
            }
            allow="gamepad; autoplay; fullscreen"
            onLoad={handleIframeLoad}
            onError={handleIframeError}
          />
        )}
      </div>
    </div>
  );
}
