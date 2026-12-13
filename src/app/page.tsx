import { prisma } from '@/lib/prisma';
import studio from '../../catalog/studio.json';
import { Discovery } from './Discovery';
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const games = await prisma.game.findMany({
    where: { hidden: false },
    orderBy: [{ createdAt: 'desc' }, { slug: 'asc' }],
    select: {
      id: true,
      title: true,
      slug: true,
      shortDescription: true,
      thumbnail: true,
      tags: true,
      developer: true,
      featured: true,
      size: true,
      type: true,
      releaseStatus: true,
      playCount: true,
      _count: { select: { reviews: true } },
    },
  });
  const ratings = await prisma.review.groupBy({
    by: ['gameId'],
    _avg: { rating: true },
    where: { game: { hidden: false } },
  });
  const averages = new Map(ratings.map((row) => [row.gameId, row._avg.rating]));
  return (
    <Discovery
      games={games.map(({ _count, tags, ...g }) => ({
        ...g,
        shortDescription: g.slug==='zombie-quarantine' && g.shortDescription.startsWith('ight through') ? 'F'+g.shortDescription : g.shortDescription,
        thumbnail:studio.find(item=>item.slug===g.slug)?.thumbnail || g.thumbnail,
        tags: JSON.parse(tags) as string[],
        rating: averages.get(g.id) ?? 0,
        reviews: _count.reviews,
      }))}
    />
  );
}
