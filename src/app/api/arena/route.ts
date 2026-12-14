import { getCurrentUser } from '@/lib/auth';
import { prisma as db } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/rate-limit';
import { board, daily, verify } from '../../../../public/ember/rules.mjs';
import { z } from 'zod';
const today = () => Math.floor(Date.now() / 86400000);
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const select = { username: true };
export async function GET() {
  const user = await getCurrentUser(),
    day = today(),
    monday = day - ((day + 3) % 7);
  const admin = user?.role === 'ADMIN';
  const [week, saves, pitches] = await Promise.all([
    db.trail.findMany({
      where: {
        slot: {
          in: Array.from(
            { length: day - monday + 1 },
            (_, i) => 'D' + (monday + i),
          ),
        },
      },
      include: { user: { select } },
      orderBy: [{ turns: 'asc' }, { userId: 'asc' }],
    }),
    user
      ? db.trail.findMany({
          where: { userId: user.id, slot: { startsWith: 'C' } },
        })
      : [],
    user
      ? db.pitch.findMany({
          where: admin ? {} : { userId: user.id },
          include: { user: { select } },
          orderBy: { createdAt: 'desc' },
          take: 100,
        })
      : [],
  ]);
  const standings = new Map<string, number>();
  for (const run of week)
    standings.set(
      run.user.username,
      (standings.get(run.user.username) || 0) + 201 - run.turns,
    );
  return Response.json(
    {
      day,
      admin,
      me: user?.id,
      stars: Object.fromEntries(saves.map((r) => [r.slot.slice(1), r.turns])),
      runs: week
        .filter((r) => r.slot === 'D' + day)
        .slice(0, 100)
        .map((r) => ({ username: r.user.username, path: r.path })),
      cup: Array.from(standings, ([username, points]) => ({ username, points }))
        .sort((a, b) => b.points - a.points)
        .slice(0, 100),
      pitches,
    },
    { headers: { 'Cache-Control': 'private,no-store' } },
  );
}
const run = z.object({
  action: z.enum(['save', 'race']),
  level: z.number().int().min(1).max(60),
  mode: z.number().int().min(0).max(2),
  day: z.number().int(),
  path: z.string().regex(/^[LRUDW]{1,200}$/),
});
const pitch = z.object({
  action: z.literal('submit'),
  title: z.string().trim().min(3).max(65),
  summary: z.string().trim().min(12).max(400),
  url: z
    .string()
    .url()
    .max(300)
    .refine((v) => {
      try {
        const u = new URL(v);
        return (
          u.protocol === 'https:' && !u.username && !u.password && !!u.hostname
        );
      } catch {
        return false;
      }
    }),
});
const review = z.object({
  action: z.enum(['publish', 'decline']),
  id: z.string().max(50),
});
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail('Sign in to continue', 401);
  if (!(await checkRateLimit(user.id, '/api/arena')).allowed)
    return fail('Try again in a minute', 429);
  const data = z
    .union([run, pitch, review])
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return fail('Check the fields and try again.');
  const a = data.data,
    userId = user.id;
  if (a.action === 'submit') {
    const { title, summary, url } = a;
    try {
      await db.pitch.create({ data: { userId, title, summary, url } });
    } catch {
      return fail('Submission failed. Check for a duplicate URL.', 409);
    }
  } else if ('id' in a) {
    if (user.role !== 'ADMIN') return fail('Admin only', 403);
    const item = await db.pitch.findUnique({
      where: { id: a.id },
      include: { user: { select } },
    });
    if (!item || item.status !== 'Pending')
      return fail('Already reviewed', 409);
    await db.$transaction(async (tx) => {
      const update = await tx.pitch.updateMany({
        where: { id: a.id, status: 'Pending' },
        data: { status: a.action === 'publish' ? 'Published' : 'Declined' },
      });
      if (update.count && a.action === 'publish')
        await tx.game.create({
          data: {
            slug: 'community-' + item.id,
            title: item.title,
            developer: item.user.username,
            shortDescription: item.summary.slice(0, 130),
            longDescription: item.summary,
            thumbnail: '/images/logo.png',
            tags: '["community"]',
            platforms: '["web"]',
            type: 'external',
            url: item.url,
          },
        });
    });
  } else {
    const race = a.action === 'race';
    if (race && a.day !== today()) return fail('New day. Reload to play.');
    const b = race ? daily(a.day) : board(a.level);
    const count = a.path.length;
    if (!verify(b, a.path) || (!race && count > b.par + [200, 6, 2][a.mode]))
      return fail('Invalid run');
    const slot = race ? 'D' + a.day : 'C' + a.mode + '-' + a.level;
    const value = race
      ? count
      : count === b.par
        ? 3
        : count <= b.par + 2
          ? 2
          : 1;
    await db.$executeRaw`INSERT INTO "Trail" ("userId","slot","turns","path") VALUES (${userId},${slot},${value},${a.path}) ON CONFLICT ("userId","slot") DO UPDATE SET "turns"=excluded."turns","path"=excluded."path" WHERE (CASE WHEN ${race} THEN excluded."turns"<"Trail"."turns" ELSE length(excluded."path")<length("Trail"."path") END)`;
  }
  return Response.json({ ok: true });
}
