import studio from "../catalog/studio.json";
import { PrismaClient } from "@prisma/client";
import games from "../catalog/games.json";

const originalUrls: Record<string, string> = {
  "pixel-runner": "https://games.example.com/pixel-runner",
  "space-defender": "https://games.example.com/space-defender",
  "puzzle-quest": "https://games.example.com/puzzle-quest",
  "dungeon-crawler-x": "https://downloads.example.com/dungeon-crawler-x.zip",
  "farm-life": "https://store.steampowered.com/app/example/farm-life",
};

// Preserve IDs, user data, visibility and any catalog entries with custom launch URLs.
export async function syncArcade(db: PrismaClient) {
  const { readFileSync } = await import("node:fs");
  const ddl = readFileSync(
    "prisma/migrations/20261214000000_arena/migration.sql",
    "utf8",
  );
  await db.$transaction(
    ddl
      .split(";")
      .filter((sql) => sql.trim())
      .map((sql) => db.$executeRawUnsafe(sql)),
  );
  await db.$transaction(
    async (tx) => {
      for (const { id: _id, ...game } of games) {
        const data = {
          ...game,
          tags: JSON.stringify(game.tags),
          screenshots: "[]",
          platforms: JSON.stringify(game.platforms),
        };
        const existing = await tx.game.findUnique({
          where: { slug: game.slug },
        });
        if (!existing) await tx.game.create({ data });
        else if (existing.url === originalUrls[game.slug])
          await tx.game.update({
            where: { id: existing.id },
            data: { ...data, releaseDate: null },
          });
      }
      for (const item of studio) {
        const { tags, ...game } = item;
        if (["emberbound", "tidebreak"].includes(game.slug))
          await tx.game.updateMany({
            where: { slug: game.slug },
            data: { size: game.slug === "tidebreak" ? "medium" : "mini" },
          });
        if (game.slug === "tidebreak")
          await tx.game.updateMany({
            where: { slug: "tidebreak", thumbnail: "/tidebreak/cover.webp" },
            data: { thumbnail: "/tidebreak/cover-v2.webp" },
          });
        await tx.game.upsert({
          where: { slug: game.slug },
          update: {},
          create: {
            ...game,
            tags: JSON.stringify(tags),
            platforms: '["web"]',
            developer: "PlayForge",
            type: "web-embed",
            size: game.slug === "tidebreak" ? "medium" : "mini",
            version: "2.2",
          },
        });
      }
    },
    { timeout: 60000 },
  );
}
