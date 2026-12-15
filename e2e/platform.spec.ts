import { test, expect } from '@playwright/test';
import { generateTOTP } from '../src/lib/totp';

test('local covers and compact layout on phone and tablet', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByText('Load more games').click();
  await page.getByText('Load more games').click();
  const cards = page.getByTestId('game-card');
  await expect(cards).toHaveCount(27);
  await page.locator('main img').evaluateAll(async (images) => {
    await Promise.all(
      images.map(async (image) => {
        const img = image as HTMLImageElement;
        img.loading = 'eager';
        await img.decode();
        if (
          !img.naturalWidth ||
          !/^\/(covers|arcade|ember|tidebreak|iron-caravan)\//.test(new URL(img.src).pathname)
        )
          throw Error('Expected a bundled cover');
      }),
    );
  });
  for (const [width, height] of [
    [320, 650],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

test('signed in user can set up two factors and recover via a single use backup', async ({
  page,
}) => {
  await page.goto('/');
  const password = 'Local-check-49320!';
  const username = 'test' + Date.now();
  const email = username + '@example.invalid';
  const send = async(action: string, data: object) =>{
    const result=await page.evaluate(async ({action,data})=>{
      const r=await fetch('/api/auth/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      return {status:r.status,body:await r.json()};
    },{action,data});
    return {ok:()=>result.status===200,status:()=>result.status,json:async()=>result.body};
  };
  const response = await send('register', { username, password, email });
  expect(response.status()).toBe(200);
  const setup = await send('2fa/enable', { password });
  expect(setup.status()).toBe(200);
  const { secret, backupCodes } = await setup.json();
  expect(
    (
      await send('2fa/verify', { code: generateTOTP(secret), action: 'setup' })
    ).ok(),
  ).toBeTruthy();
  const me = async () =>
    page.evaluate(async()=> (await (await fetch('/api/auth/me')).json()).user);
  expect(await me()).not.toHaveProperty('twoFactorSecret');
  await send('logout', {});
  expect(
    (await (await send('login', { email, password })).json()).requires2FA,
  ).toBe(true);
  expect(await me()).toBeNull();
  expect(
    (await send('2fa/verify', { action: 'login', code: backupCodes[0] })).ok(),
  ).toBeTruthy();
  expect((await me()).username).toBe(username);
  await send('logout', {});
  await send('login', { email, password });
  expect(
    (
      await send('2fa/verify', { action: 'login', code: backupCodes[0] })
    ).status(),
  ).toBe(401);
});

test('Iron Caravan launches from the featured game with a bundled cover', async ({ page }) => {
  await page.goto('/');
  const spot = page.getByRole('region', { name: 'Featured games' });
  await expect(spot.getByRole('heading')).toHaveText('Iron Caravan');
  const cover = spot.locator('img');
  await expect.poll(() => cover.evaluate((img: HTMLImageElement) =>
    img.naturalWidth > 0 && new URL(img.src).pathname === '/iron-caravan/cover.webp'
  )).toBe(true);
  await spot.getByRole('link', { name: 'Play Now' }).click();
  await expect(page).toHaveURL(/\/play\/iron-caravan$/);
  const game = page.frameLocator('iframe[src*="iron-caravan"]');
  await game.locator('#start').click();
  await expect(game.locator('#task')).toHaveText('Reach the Wayfarer');
});
