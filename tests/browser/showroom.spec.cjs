const { test, expect } = require('@playwright/test');

async function unlock(page) {
  await page.goto('/studios');
  await page.getByLabel('Access passphrase').fill(process.env.SHOWROOM_PASSWORD);
  await page.getByRole('button', { name: 'Unlock Showroom' }).click();
  await expect(page.getByRole('navigation', { name: 'Showroom experiences' })).toBeVisible();
}

test('showroom studios render and switch', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await unlock(page);
  const nav = page.getByRole('navigation', { name: 'Showroom experiences' });
  for (const [title, selector] of [
    ['Explore Androids', '#main > *'],
    ['Build My Android', '#main > *'],
    ['Compare Technology', '.hw-compare table'],
    ['Build My Box', '.bx-object .bx-face']
  ]) {
    await nav.getByRole('button', { name: new RegExp(title) }).click();
    const frame = page.frameLocator('iframe[title="STINNZO ' + title + ' interactive experience"]');
    await expect(frame.locator(selector).first()).toBeVisible();
    await expect(page.getByText('NOW PREPARING', { exact: true })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath(title + '.png'), fullPage: true });
  }
  await nav.getByRole('button', { name: /Experience Android/ }).click();
  await expect(page.locator('canvas[aria-label="Interactive cabin and Android display"]')).toBeVisible();
  await expect(page.getByLabel('Camera view')).toBeEnabled();
  await page.screenshot({ path: info.outputPath('cabin.png'), fullPage: true });
  await page.getByRole('button', { name: 'Software', exact: true }).click();
  await expect(page.frameLocator('iframe[title="STINNZO Experience Android interactive experience"]').locator('#main > *').first()).toBeVisible();
  await page.getByRole('button', { name: '3D Cabin', exact: true }).click();
  await expect(page.getByLabel('Camera view')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('critical assets are served', async ({ request }) => {
  for (const path of ['/STINNZO-Experience.html', '/cabin/stinnzo-sedan.glb', '/models/stinnzo-x80.glb', '/image.png']) {
    const response = await request.get(path);
    expect(response.ok(), path).toBeTruthy();
    expect((await response.body()).length, path).toBeGreaterThan(100);
  }
});

test('enquiry form requires input and does not send real requests', async ({ page }, info) => {
  let submissions = 0;
  await page.route('**/api/enquiry', route => { submissions++; return route.fulfill({ status: 200, json: { referenceId: 'CI-TEST' } }); });
  await page.goto('/enquiry');
  const form = page.locator('form').filter({ has: page.locator('input[type=email]') });
  await expect(form).toBeVisible();
  await form.locator('button[type=submit]').click();
  expect(await form.evaluate(el => el.checkValidity())).toBe(false);
  expect(submissions).toBe(0);
  await page.screenshot({ path: info.outputPath('enquiry.png'), fullPage: true });
});
