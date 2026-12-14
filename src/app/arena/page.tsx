'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import './arena.css';
type Arena = {
  me?: string;
  admin: boolean;
  runs: { username: string; path: string }[];
  cup: { username: string; points: number }[];
  pitches: {
    id: string;
    title: string;
    url: string;
    summary: string;
    status: string;
    user: { username: string };
  }[];
};
export default function Arena() {
  const [data, set] = useState<Arena>(),
    [notice, tell] = useState(''),
    [busy, lock] = useState(false);
  async function load() {
    try {
      const r = await fetch('/api/arena');
      if (!r.ok) throw Error();
      set(await r.json());
    } catch {
      tell('Could not load the arena. Please refresh.');
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function send(payload: object, form?: HTMLFormElement) {
    lock(true);
    try {
      const res = await fetch('/api/arena', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        tell((await res.json()).error);
        return;
      }
      form?.reset();
      tell(form ? 'Sent for review.' : 'Review saved.');
      await load();
    } catch {
      tell('Unable to save. Please retry.');
    } finally {
      lock(false);
    }
  }
  return (
    <main className="arena wrap">
      <section>
        <strong>EMBERBOUND / DAILY CHALLENGE</strong>
        <h1>Race the trail</h1>
        <p>
          Collect every light in the fewest turns. Race a player’s recorded
          route or set the pace. A new trail opens at midnight UTC.
        </p>
        <Link href="/play/emberbound?race=1">Start today’s race →</Link>{' '}
        <a href="#studio">Submit a game</a>
      </section>
      {data && !data.me && (
        <p>
          <Link href="/login">Sign in</Link> to enter the cup, sync campaign
          stars and submit games.
        </p>
      )}
      <div className="rankings">
        <article>
          <h2>Today’s ghosts</h2>
          <p>Choose a rival to follow their blue fox.</p>
          {data?.runs.map(({ username, path }, i) => (
            <div key={username}>
              {i + 1}.{' '}
              <Link href={'/players/' + encodeURIComponent(username)}>
                {username}
              </Link>{' '}
              {path.length} turns{' '}
              <Link
                href={
                  '/play/emberbound?race=1&rival=' +
                  encodeURIComponent(username)
                }
              >
                Race →
              </Link>
            </div>
          ))}
          {!data?.runs.length && 'No recorded races yet.'}
        </article>
        <article>
          <h2>Weekly cup</h2>
          <p>
            201 points minus your best turn count each day. Resets Monday UTC.
          </p>
          {data?.cup.map(({ username, points }, i) => (
            <div key={username}>
              {i + 1}.{' '}
              <Link href={'/players/' + encodeURIComponent(username)}>
                {username}
              </Link>{' '}
              {points} pts
            </div>
          ))}
          {!data?.cup.length && 'Finish a daily race to enter.'}
        </article>
      </div>
      <article id="studio">
        <h2>Developer studio</h2>
        <p>
          Submit your own hosted game for review. Approved games open on your
          site.
        </p>
        {data?.me ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(
                {
                  action: 'submit',
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                },
                e.currentTarget,
              );
            }}
          >
            <input
              name="title"
              placeholder="Game title"
              aria-label="Game title"
              required
              minLength={3}
              maxLength={65}
            />
            <input
              name="url"
              placeholder="https://…"
              aria-label="Game URL"
              required
              type="url"
              pattern="https://.+"
              maxLength={300}
            />
            <textarea
              name="summary"
              aria-label="Description"
              placeholder="Describe the game and controls"
              required
              minLength={12}
              maxLength={400}
            />
            <button disabled={busy}>Submit for review</button>
          </form>
        ) : (
          <Link href="/login">Sign in to submit</Link>
        )}
        <p role="status">{notice}</p>
        {data?.pitches.map((p) => (
          <div key={p.id}>
            <strong>
              {p.title} · {p.status}
            </strong>{' '}
            by {p.user.username}
            <p>{p.summary}</p>
            <a href={p.url} target="_blank" rel="noopener noreferrer">
              {p.url}
            </a>
            {data.admin && p.status === 'Pending' && (
              <>
                <button
                  disabled={busy}
                  onClick={() => send({ action: 'publish', id: p.id })}
                >
                  Publish
                </button>{' '}
                <button
                  disabled={busy}
                  onClick={() => send({ action: 'decline', id: p.id })}
                >
                  Decline
                </button>
              </>
            )}
          </div>
        ))}
      </article>
    </main>
  );
}
