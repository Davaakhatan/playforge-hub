import { PrismaClient } from '@prisma/client';
import games from '../catalog/games.json';

const originalUrls: Record<string, string> = {
  'pixel-runner': 'https://games.example.com/pixel-runner',
  'space-defender': 'https://games.example.com/space-defender',
  'puzzle-quest': 'https://games.example.com/puzzle-quest',
  'dungeon-crawler-x': 'https://downloads.example.com/dungeon-crawler-x.zip',
  'farm-life': 'https://store.steampowered.com/app/example/farm-life',
};

// Preserve IDs, user data, visibility and any catalog entries with custom launch URLs.
export async function syncArcade(db: PrismaClient) {
  await db.$transaction(async (tx) => {
    for (const { id: _id, ...game } of games) {
      const data = {
        ...game,
        tags: JSON.stringify(game.tags),
        screenshots: '[]',
        platforms: JSON.stringify(game.platforms),
      };
      const existing = await tx.game.findUnique({ where: { slug: game.slug } });
      if (!existing) await tx.game.create({ data });
      else if (existing.url === originalUrls[game.slug])
        await tx.game.update({
          where: { id: existing.id },
          data: { ...data, releaseDate: null },
        });
    }
  });
}
