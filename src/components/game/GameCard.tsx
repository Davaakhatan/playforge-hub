'use client';

import { useState } from 'react';
import Link from 'next/link';
import {Cover} from '@/components/game/Cover';
import type { GameEntry } from '@/types';
import { SizeBadge, TypeBadge, StatusBadge } from '@/components/ui/Badge';
import { Rating } from '@/components/ui/Rating';
import { cn } from '@/lib/utils';

interface GameCardProps {
  game: GameEntry;
  className?: string;
}

// Simple blur placeholder - a gradient SVG encoded as base64
const blurDataURL = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIyNSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImciIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0b3AtY29sb3I9IiMyNzI3MmEiLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMxODE4MWIiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIyNSIgZmlsbD0idXJsKCNnKSIvPjwvc3ZnPg==';

export function GameCard({ game, className }: GameCardProps) {
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <Link
      href={`/games/${game.slug}`}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-blue-500/10 hover:ring-2 hover:ring-blue-500/50 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none dark:hover:shadow-blue-500/5',
        className
      )}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-100 dark:bg-zinc-800">
        {imgError ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-800 dark:to-zinc-900">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-12 w-12 text-zinc-400 dark:text-zinc-600"
            >
              <path d="M11.25 5.337c0-.355-.186-.676-.401-.959a1.647 1.647 0 01-.349-1.003c0-1.036 1.007-1.875 2.25-1.875S15 2.34 15 3.375c0 .369-.128.713-.349 1.003-.215.283-.401.604-.401.959 0 .332.278.598.61.578 1.91-.114 3.79-.342 5.632-.676a.75.75 0 01.878.645 49.17 49.17 0 01.376 5.452.657.657 0 01-.66.664c-.354 0-.675-.186-.958-.401a1.647 1.647 0 00-1.003-.349c-1.035 0-1.875 1.007-1.875 2.25s.84 2.25 1.875 2.25c.369 0 .713-.128 1.003-.349.283-.215.604-.401.959-.401.31 0 .557.262.534.571a48.774 48.774 0 01-.595 4.845.75.75 0 01-.61.61c-1.82.317-3.673.533-5.555.642a.58.58 0 01-.611-.581c0-.355.186-.676.401-.959.221-.29.349-.634.349-1.003 0-1.035-1.007-1.875-2.25-1.875s-2.25.84-2.25 1.875c0 .369.128.713.349 1.003.215.283.401.604.401.959a.641.641 0 01-.658.643 49.118 49.118 0 01-4.708-.36.75.75 0 01-.645-.878c.293-1.614.504-3.257.629-4.924A.53.53 0 005.337 15c-.355 0-.676.186-.959.401-.29.221-.634.349-1.003.349-1.036 0-1.875-1.007-1.875-2.25s.84-2.25 1.875-2.25c.369 0 .713.128 1.003.349.283.215.604.401.959.401a.656.656 0 00.659-.663 47.703 47.703 0 00-.31-4.82.75.75 0 01.83-.832c1.343.155 2.703.254 4.077.294a.64.64 0 00.657-.642z" />
            </svg>
          </div>
        ) : (
          <Cover slug={game.slug}
            src={game.thumbnail}
            alt={game.title}
            fill
            className={cn(
              'object-cover transition-all duration-500 group-hover:scale-110',
              imgLoaded ? 'opacity-100' : 'opacity-0'
            )}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            placeholder="blur"
            blurDataURL={blurDataURL}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
          />
        )}

        {/* Play button overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-all duration-300 group-hover:bg-black/40">
          <div className="flex h-14 w-14 scale-0 items-center justify-center rounded-full bg-white/90 shadow-lg transition-all duration-300 group-hover:scale-100 dark:bg-zinc-900/90">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="ml-1 h-6 w-6 text-blue-600 dark:text-blue-400"
            >
              <path
                fillRule="evenodd"
                d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>

        {/* Badges overlay */}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          {game.featured && (
            <div className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1 text-xs font-semibold text-white shadow-md">
              Featured
            </div>
          )}
          {game.releaseStatus !== 'released' && (
            <StatusBadge status={game.releaseStatus} />
          )}
        </div>

        {/* Game type indicator */}
        <div className="absolute bottom-2 right-2">
          <TypeBadge type={game.type} />
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-start justify-between gap-2">
          <h3 className="font-semibold text-zinc-900 transition-colors group-hover:text-blue-600 line-clamp-1 dark:text-white dark:group-hover:text-blue-400">
            {game.title}
          </h3>
        </div>

        {game.developer && (
          <p className="mb-1.5 text-xs text-zinc-500 dark:text-zinc-500">
            by {game.developer}
          </p>
        )}

        {game.averageRating !== undefined && game.reviewCount !== undefined && game.reviewCount > 0 && (
          <Rating
            rating={game.averageRating}
            reviewCount={game.reviewCount}
            size="sm"
            className="mb-2"
          />
        )}

        <p className="mb-3 flex-1 text-sm text-zinc-600 line-clamp-2 dark:text-zinc-400">
          {game.shortDescription}
        </p>

        <div className="mt-auto flex items-center justify-between">
          <SizeBadge size={game.size} />
          <span className="text-xs font-medium text-blue-600 opacity-0 transition-opacity group-hover:opacity-100 dark:text-blue-400">
            View Details
          </span>
        </div>
      </div>
    </Link>
  );
}
