import { test, expect } from '@playwright/test';
import { board, solve, daily } from '../public/ember/rules.mjs';

test('complete 60 hard trails via inputs and reopen saved map', async ({
  page,
}) => {
  test.setTimeout(100000);
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/ember/index.html');
  await page.getByText('Hard', { exact: true }).click();
  await page.getByText(/^Begin/).click();
  for (let level = 1; level <= 60; level++) {
    const path = solve(board(level))!;
    await page.evaluate((path) => {
      for (const m of path) {
        const key = (
          {
            L: 'ArrowLeft',
            R: 'ArrowRight',
            U: 'ArrowUp',
            D: 'ArrowDown',
            W: ' ',
          } as Record<string, string>
        )[m];
        window.dispatchEvent(new KeyboardEvent('keydown', { key }));
      }
    }, path);
    if (level < 60) await page.getByText(/^Next trail/).click();
  }
  await expect(page.getByText('Dawn returns')).toBeVisible();
  await page.reload();
  await expect(page.getByText(/180 ★/)).toBeVisible();
});
test('sync verified trails, race a rival, reject invalid input and queue hosted games', async ({
  page,
}) => {
  await page.goto('/arena');
  const send = (url: string, data: object) =>
    page.evaluate(
      async ({ url, data }) => {
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(data),
        });
        return r.status;
      },
      { url, data },
    );
  const username = 'pip' + Date.now();
  expect(
    await send('/api/auth/register', {
      username,
      email: username + '@example.invalid',
      password: 'HoldTheLine321!',
    }),
  ).toBe(200);
  const day = Math.floor(Date.now() / 86400000);
  const race = {
    day,
    level: 1,
    mode: 1,
    action: 'race',
    path: solve(daily(day)),
  };
  expect(await send('/api/arena', { ...race, path: 'R' })).toBe(400);
  expect(await send('/api/arena', race)).toBe(200);
  expect(
    await send('/api/arena', {
      ...race,
      action: 'save',
      path: solve(board(1)),
    }),
  ).toBe(200);
  expect(
    await send('/api/arena', {
      action: 'submit',
      title: 'Sky Path',
      summary: 'Tap the moon to fly.',
      url: 'http://example.invalid/',
    }),
  ).toBe(400);
  expect(
    await send('/api/arena', {
      action: 'submit',
      title: 'Sky Path',
      summary: 'Tap the moon to fly.',
      url: 'https://example.invalid/',
    }),
  ).toBe(200);
  expect(await send('/api/arena', { action: 'publish', id: 'fake' })).toBe(403);
  await page.goto('/play/emberbound');
  const frame = page.frameLocator('iframe');
  await expect(frame.getByText(/Continue/)).toBeVisible();
  await page.goto('/arena');
  await expect(page.getByText('Sky Path · Pending')).toBeVisible();
  await page.getByText('Race →', { exact: true }).first().click();
  await expect(frame.locator('.ghost')).toHaveCount(1);
});
