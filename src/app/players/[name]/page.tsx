import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import '../../arena/arena.css';
export default async function Player({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  const p = await prisma.user.findUnique({
    where: { username: decodeURIComponent(name) },
    select: {
      username: true,
      level: true,
      xp: true,
      bio: true,
      trails: { select: { slot: true, turns: true } },
      pitches: {
        where: { status: 'Published' },
        select: { id: true, title: true },
      },
    },
  });
  if (!p) notFound();
  const campaign = p.trails.filter((t) => t.slot.startsWith('C'));
  return (
    <main className="arena wrap">
      <section>
        <strong>
          LEVEL {p.level} · {p.xp} XP
        </strong>
        <h1>{p.username}</h1>
        <p>{p.bio}</p>
        <Link href="/arena">Arena →</Link>
      </section>
      <article>
        <h2>Emberbound</h2>
        <p>
          {campaign.reduce((n, t) => n + t.turns, 0)} stars · {campaign.length}{' '}
          clears · {p.trails.length - campaign.length} daily finishes
        </p>
        {p.pitches.map((g) => (
          <div key={g.id}>
            <Link href={'/games/community-' + g.id}>{g.title}</Link>
          </div>
        ))}
      </article>
    </main>
  );
}
