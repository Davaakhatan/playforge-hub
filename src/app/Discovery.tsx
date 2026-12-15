'use client';

import { useState } from 'react';
import {Cover} from '@/components/game/Cover';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Shuffle,
  Search,
  SlidersHorizontal,
  Star,
  Heart,
  Clock3,
  LayoutGrid,
  X,
  ArrowUpRight,
  Gamepad2,
} from 'lucide-react';
import { useLibrary } from '@/features/library/LibraryContext';
import { FilterSidebar } from '@/components/filter';

type Game = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  thumbnail: string;
  tags: string[];
  developer: string | null;
  featured: boolean;
  size: string;
  type: string;
  releaseStatus: string;
  playCount: number;
  rating: number;
  reviews: number;
};
const detail = (game: Game) => '/games/' + game.slug;
const launch = (game: Game) =>
  game.type === 'web-embed' ? '/play/' + game.slug : detail(game);
function Save({ game }: { game: Game }) {
  const { isFavorite, toggleFavorite } = useLibrary();
  const saved = isFavorite(game.id);
  return (
    <button
      className="save"
      aria-label={'Favorite ' + game.title}
      aria-pressed={saved}
      onClick={() => toggleFavorite(game.id)}
    >
      <Heart size={19} fill={saved ? 'currentColor' : 'none'} />
    </button>
  );
}
function Spotlight({ games }: { games: Game[] }) {
  const [index, set] = useState(0);
  const game = games[index % games.length];
  return (
    <section className="spot" aria-label="Featured games">
      <Cover slug={game.slug}
        key={game.id}
        src={game.thumbnail}
        alt=""
        fill
        priority
        sizes="(max-width: 768px) 100vw, 800px"
        unoptimized={game.thumbnail.startsWith('/arcade/')}
      />
      <div className="spotInfo" aria-live="polite">
        <div className="eyebrow">
          <Star size={15} fill="currentColor" /> Featured game
        </div>
        <h2>
          <Link href={detail(game)}>{game.title}</Link>
        </h2>
        <p>{game.shortDescription}</p>
        <div className="flex items-center gap-3">
          <Link className="launch" href={launch(game)}>
            <Play size={18} fill="currentColor" />
            {game.type === 'web-embed' ? 'Play Now' : 'View Game'}
          </Link>
          <Save game={game} />
        </div>
      </div>
      {games.length > 1 && (
        <>
          <div className="dots">
            {games.map((g, i) => (
              <button
                key={g.id}
                aria-label={'Feature ' + g.title}
                aria-pressed={game === g}
                onClick={() => set(i)}
              />
            ))}
          </div>
          <div className="arrows">
            <button
              aria-label="Previous game"
              onClick={() => set((index + games.length - 1) % games.length)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next game"
              onClick={() => set((index + 1) % games.length)}
            >
              <ChevronRight />
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export function Discovery({ games }: { games: Game[] }) {
  const params = useSearchParams(),
    router = useRouter();
  const [filters, show] = useState(false);
  const [limit, more] = useState(12);
  const { isFavorite, recentlyPlayed } = useLibrary();
  const search = params.get('search') || '',
    sort = params.get('sort') || 'featured',
    shelf = params.get('shelf');
  const tags = [...new Set(games.flatMap((g) => g.tags))].sort();
  const selected = params.getAll('tag');
  const quick = [
    'arcade',
    'action',
    'puzzle',
    'adventure',
    'racing',
    'casual',
    'strategy',
  ].filter((tag) => tags.includes(tag));
  const recent = new Map(recentlyPlayed.map(({ gameId }, i) => [gameId, i]));
  const match = (key: string, value: string) =>
    !params.has(key) || params.getAll(key).includes(value);
  function change(key: string, value: string) {
    const query = new URLSearchParams(params);
    if (value) query.set(key, value);
    else query.delete(key);
    window.history.replaceState(null, '', query.size ? '/?' + query : '/');
    more(12);
  }
  const active = !!(
    search ||
    shelf ||
    selected.length ||
    ['size', 'type', 'status'].some((k) => params.has(k))
  );
  const featured = games
    .filter((g) => g.featured)
    .sort(
      (a, b) =>
        Number(b.slug === 'iron-caravan') - Number(a.slug === 'iron-caravan') ||
        Number(b.slug === 'tidebreak') - Number(a.slug === 'tidebreak'),
    )
    .slice(0, 6);
  const results = games.filter(
    (g) =>
      match('size', g.size) &&
      match('type', g.type) &&
      match('status', g.releaseStatus) &&
      (!selected.length || g.tags.some((tag) => selected.includes(tag))) &&
      (shelf !== 'saved' || isFavorite(g.id)) &&
      (shelf !== 'recent' || recent.has(g.id)) &&
      [g.title, g.developer, g.shortDescription, ...g.tags]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  if (sort === 'oldest') results.reverse();
  results.sort((a, b) => {
    switch (sort) {
      case 'top-rated':
        return b.rating - a.rating;
      case 'most-reviewed':
        return b.reviews - a.reviews;
      case 'popular':
        return b.playCount - a.playCount;
      case 'a-z':
        return a.title.localeCompare(b.title);
      case 'z-a':
        return b.title.localeCompare(a.title);
      case 'featured':
        return shelf === 'recent'
          ? recent.get(a.id)! - recent.get(b.id)!
          : Number(b.featured) - Number(a.featured);
      default:
        return 0;
    }
  });
  return (
    <div className="wrap discovery">
      {!active && featured.length > 0 && <Spotlight games={featured} />}
      <div className="toolbar">
        <h1>
          {active ? 'Results' : 'All Games'} <span>{results.length}</span>
        </h1>
        <label className="find">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search games..."
            aria-label="Search games"
            value={search}
            onChange={(e) => change('search', e.target.value)}
          />
          {!search && <kbd>/</kbd>}
        </label>
        <button
          className="mix"
          disabled={!results.length}
          onClick={() =>
            router.push(
              launch(results[Math.floor(Math.random() * results.length)]),
            )
          }
        >
          <Shuffle size={17} />
          Surprise me
        </button>
      </div>
      <div className="tools">
        <div className="chips">
          <button
            aria-pressed={!selected.length && !shelf}
            onClick={() => {
              const q = new URLSearchParams(params);
              q.delete('tag');
              q.delete('shelf');
              window.history.replaceState(null, '', q.size ? '/?' + q : '/');
            }}
          >
            <LayoutGrid size={15} />
            All
          </button>
          {quick.map((tag) => (
            <button
              key={tag}
              aria-pressed={selected.includes(tag)}
              onClick={() => change('tag', selected.includes(tag) ? '' : tag)}
            >
              {tag}
            </button>
          ))}
          {(['saved', 'recent'] as const).map((key) => (
            <button
              key={key}
              aria-pressed={shelf === key}
              onClick={() => change('shelf', shelf === key ? '' : key)}
            >
              {key === 'saved' ? <Heart size={15} /> : <Clock3 size={15} />}
              {key}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <select
            aria-label="Sort games"
            value={sort}
            onChange={(e) => change('sort', e.target.value)}
          >
            {Object.entries({
              featured: shelf === 'recent' ? 'Last played' : 'Featured',
              popular: 'Most played',
              'top-rated': 'Top rated',
              'most-reviewed': 'Most reviewed',
              newest: 'Newest',
              oldest: 'Oldest',
              'a-z': 'A–Z',
              'z-a': 'Z–A',
            }).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
          <button aria-expanded={filters} onClick={() => show(!filters)}>
            <SlidersHorizontal size={16} />
            Filters
          </button>
        </div>
      </div>
      {filters && <FilterSidebar tags={tags} className="advanced" />}
      {active && (
        <button
          className="reset"
          onClick={() => window.history.replaceState(null, '', '/')}
        >
          <X size={15} />
          Clear all filters
        </button>
      )}
      <div className="tiles">
        {results.slice(0, limit).map((g) => (
          <article key={g.id} data-testid="game-card">
            <Link href={detail(g)} className="cover">
              <Cover slug={g.slug}
                src={g.thumbnail}
                fill
                alt=""
                sizes="(max-width: 700px) 100vw, 400px"
                unoptimized={g.thumbnail.startsWith('/arcade/')}
              />
              <span className="sr-only">{g.title} details</span>
            </Link>
            <Save game={g} />
            <div className="tileText">
              <div>
                <h2>
                  <Link href={detail(g)}>{g.title}</Link>
                </h2>
                <p>
                  {g.tags.slice(0, 2).join(' · ') || g.developer}
                  {g.reviews > 0 && ' · ★ ' + g.rating.toFixed(1)}
                  {g.releaseStatus !== 'released' && ' · ' + g.releaseStatus}
                </p>
              </div>
              <Link
                aria-label={
                  (g.type === 'web-embed' ? 'Play ' : 'View ') + g.title
                }
                href={launch(g)}
              >
                {g.type === 'web-embed' ? (
                  <Play size={17} fill="currentColor" />
                ) : (
                  <ArrowUpRight size={18} />
                )}
              </Link>
            </div>
          </article>
        ))}
      </div>
      {!results.length && (
        <div className="py-16 text-center">
          <Gamepad2 className="mx-auto mb-3" />
          {shelf === 'saved'
            ? 'No favorites here yet. Tap a heart to save a game.'
            : shelf === 'recent'
              ? 'No recently played games here.'
              : 'No matching games. Try another search or clear your filters.'}
        </div>
      )}
      {results.length > limit && (
        <button className="mix mx-auto mt-8" onClick={() => more(limit + 12)}>
          Load more games
        </button>
      )}
    </div>
  );
}
