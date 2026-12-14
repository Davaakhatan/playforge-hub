import { test, expect } from '@playwright/test';
import games from '../catalog/games.json';

test('browse, search, save and restore filters', async ({ page }) => {
  await page.goto('/');
  const previous = await page.locator('.spot h2').innerText();
  await page.getByRole('button', { name: 'Next game' }).click();
  await expect(page.locator('.spot h2')).not.toHaveText(previous);
  await page.getByRole('searchbox').fill('PIXEL RUNNER');
  await expect(page.getByTestId('game-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Favorite Pixel Runner' }).click();
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Saved' }).click();
  await page.reload();
  await expect(page.getByTestId('game-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('button', { name: /^racing$/i }).click();
  await expect(page.getByTestId('game-card')).toHaveCount(1);
  await expect(page.getByTestId('game-card')).toContainText('Neon Shift');
});

for (const game of games) {
  test(game.title + ' starts, responds and resumes', async ({ page }) => {
    await page.goto('/play/' + game.slug);
    const gameFrame = page.frameLocator('iframe');
    await gameFrame.getByText('Start game').click();
    if (game.slug === 'circuit-bloom' || game.slug === 'frost-trail') {
      await gameFrame.locator('section button:enabled').first().click();
      await expect(gameFrame.locator('#hint')).toContainText(
        game.slug === 'frost-trail' ? '9 tiles left' : '1 move',
      );
    } else if (game.slug === 'farm-life') {
      await gameFrame.getByText('🌾', { exact: true }).first().click();
      await expect(gameFrame.locator('#score')).toHaveText('Score 2');
    } else if (game.slug === 'puzzle-quest') {
      await gameFrame.locator('section button').first().click();
      await expect(gameFrame.locator('section button').first()).not.toHaveText(
        '?',
      );
    } else if (game.slug === 'dungeon-crawler-x') {
      if (await gameFrame.locator('section button').nth(1).isEnabled())
        await gameFrame.locator('section button').nth(1).click();
      if ((await gameFrame.locator('#score').innerText()) === 'Score 100')
        await gameFrame.locator('section button').nth(4).click();
      await expect(gameFrame.locator('#score')).toHaveText('Score 99');
    } else {
      await gameFrame.locator('canvas').click();
    }
    await gameFrame.getByText('Pause', { exact: true }).click();
    await gameFrame.getByText('Resume').click();
    await expect(gameFrame.locator('#pause')).toBeVisible();
  });
}

test('guests can revisit built-in games and restart the frame', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('playforge_play_count','99'));
  await page.goto('/play/pixel-runner');
  await expect(page.getByText('Opening Pixel Runner…')).not.toBeVisible({timeout:5000});
  await page.frameLocator('iframe').getByText('Start game').click();
  await page.getByRole('button',{name:'Restart game',exact:true}).click();
  await expect(page.frameLocator('iframe').getByText('Start game')).toBeVisible();
});

test('finish a dungeon, publish once and play again on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/play/dungeon-crawler-x');
  const game = page.frameLocator('iframe');
  await game.getByText('Start game').click();
  const tiles = game.locator('section button');
  const map = await tiles.allTextContents();
  let current = 0;
  for (const target of [3, 15]) {
    const queue = [[current]],
      seen = new Set([current]);
    while (queue.length) {
      const path = queue.shift()!;
      const pos = path[path.length - 1];
      if (pos === target) {
        for (const cell of path.slice(1)) await tiles.nth(cell).click();
        current = target;
        break;
      }
      for (const next of [pos - 4, pos + 4, pos - 1, pos + 1]) {
        if (
          next < 0 ||
          next > 15 ||
          seen.has(next) ||
          map[next] === '🧱' ||
          (next === 15 && target === 3) ||
          Math.abs((next % 4) - (pos % 4)) > 1
        )
          continue;
        seen.add(next);
        queue.push([...path, next]);
      }
    }
    expect(current).toBe(target);
  }
  await game.getByText('Post score to leaderboard').click();
  await expect(game.locator('#submit')).toHaveText(/Posted · Rank #/);
  await expect(game.locator('#submit')).toBeDisabled();
  await game.getByText('Play again').click();
  await expect(game.locator('#best')).not.toHaveText('Best 0');
  await expect(game.locator('#score')).toHaveText('Score 100');
});
