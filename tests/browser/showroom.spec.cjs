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
  for (const path of ['/STINNZO-Experience.html', '/cabin/stinnzo-sedan.glb', '/models/stinnzo-x80.glb', '/image.webp']) {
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


test('hardware family selection and configure handoff stay synchronized', async ({ page }) => {
  await unlock(page);
  const nav = page.getByRole('navigation', { name: 'Showroom experiences' });
  const family = page.getByRole('button', { name: 'T100', exact: true });
  await expect(page.getByText('NOW PREPARING', { exact: true })).toHaveCount(0);
  await family.click();
  await expect(family).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'T100', exact: true })).toHaveCount(2);
  await page.getByRole('button', { name: /Configure this family/ }).click();
  await expect(nav.getByRole('button', { name: /Build My Android/ })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'T100', exact: true })).toHaveCount(2);
  await page.getByRole('button', { name: 'TS7', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'TS7', exact: true })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'TS7', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('failed embed displays recovery and retry restores active studio', async ({ page }) => {
  let fail = true;
  await page.route('**/STINNZO-Experience.html*', async route => {
    if (fail) await route.fulfill({ status: 503, contentType: 'text/html', body: '<html><body>Temporary failure</body></html>' });
    else await route.continue();
  });
  await unlock(page);
  const retry = page.getByRole('button', { name: /Retry experience/ });
  await expect(retry).toBeVisible();
  fail = false;
  await retry.click();
  const frame = page.frameLocator('iframe[title="STINNZO Explore Androids interactive experience"]');
  await expect(frame.locator('#main > *').first()).toBeVisible();
  await expect(retry).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Configure this family/ })).toBeEnabled();
});



for (const viewport of [{width:320,height:740},{width:360,height:800},{width:390,height:844},{width:430,height:932}]) {
  test('portrait homepage '+viewport.width, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'Dedicated portrait coverage');
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    await page.goto('/');
    const hero = page.locator('[aria-label="Stinnzo World 3D portal"]');
    await expect(hero.locator('canvas')).toBeVisible();
    await page.screenshot({path:info.outputPath('world.png'),timeout:60000});
    await page.goto('/?home=1');
    const podium = page.locator('#showroom-3d');
    await expect(podium.locator('canvas:visible')).toBeVisible();
    await expect(podium).toHaveAttribute('data-models-ready','true',{timeout:90000});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({path:info.outputPath('showroom.png'),timeout:60000});
  });
}


test('desktop homepage renders all foreground GLBs for final material review', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Desktop material review');
  test.setTimeout(180000);
  await page.goto('/?home=1');
  const podium = page.locator('#showroom-3d');
  await expect(podium.locator('canvas:visible')).toBeVisible();
  await expect(podium).toHaveAttribute('data-models-ready','true',{timeout:90000});
  await expect(podium.getByRole('button', { name: /product rotation|X80 display/ })).toHaveCount(0);
  await page.screenshot({path:info.outputPath('desktop-material-review.png'),timeout:60000});
});

test('phone showroom keeps product selection across orientation changes', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Touch navigation');
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?home=1', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: /product rotation|X80 display/ })).toHaveCount(0);
  const stage = page.locator('#showroom-3d');
  await expect(stage).toHaveAttribute('data-models-ready', 'true', { timeout: 90000 });
  const next = stage.getByRole('button', { name: 'Next product' });
  await next.click();
  await expect(stage.getByRole('heading')).toHaveText('Diamond X80');
  await expect(stage.getByRole('link', { name: /Explore X80/ })).toHaveAttribute('href', '/products/x80');
  await expect(stage.getByRole('button', { name: /product rotation|X80 display/ })).toHaveCount(0);
  // Some phone browsers expose a 980px layout viewport on first load.
  await page.setViewportSize({ width: 980, height: 720 });
  await expect(next).toBeInViewport();
  await expect(stage).toHaveAttribute('data-focused-product', 'x80');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(next).toBeInViewport();
  await expect(stage.getByRole('heading')).toHaveText('Diamond X80');
  await stage.getByRole('button', { name: 'Full showroom' }).click();
  await expect(stage.getByRole('heading')).toHaveText('Explore STINNZO');
  await stage.getByRole('button', { name: 'Product view' }).click();
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(stage.getByRole('heading')).toHaveText('Diamond X80');
  await stage.getByRole('button', { name: 'Previous product' }).click();
  await expect(stage.getByRole('heading')).toHaveText('Stinnzo X6');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('navigation, FAQ animation and enquiry tabs stay interactive', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/enquiry', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Open navigation (menu|sidebar)/ }).click();
  await page.getByRole('button', { name: 'Close sidebar' }).click();
  await expect(page.getByRole('complementary', { name: 'Site navigation' })).toHaveCount(0);
  const faq = page.locator('main button[aria-expanded=false]').first();
  const label = await faq.innerText();
  await faq.click();
  await expect(page.locator('main button[aria-expanded=true]')).toContainText(label.split('\n').pop());
  await page.getByRole('tab', { name: /General Query/ }).click();
  await expect(page.getByRole('heading', { name: 'General Query' })).toBeVisible();
  await page.locator('main canvas').scrollIntoViewIfNeeded();
  await expect(page.locator('main canvas')).toBeVisible();
  expect(errors).toEqual([]);
});

test('product selector switches models and clears the phone menu', async ({ page }, info) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/products', { waitUntil: 'domcontentloaded' });
  test.setTimeout(240000);
  const viewer = page.getByLabel('Interactive 3D product stage');
  const selector = page.getByRole('group', { name: 'Select 3D preview model' });
  if (info.project.name === 'mobile') {
    const menu = await page.getByRole('button', { name: 'Open navigation menu' }).boundingBox();
    const title = await page.locator('main').getByText('STINNZO HARDWARE ARCHIVE', { exact: true }).boundingBox();
    expect(title.y).toBeGreaterThan(menu.y + menu.height);
  }
  await expect(viewer.locator('canvas')).toBeVisible();
  await expect(viewer.locator('canvas')).toHaveAttribute('data-model', 'x80', { timeout: 60000 });
  for (const model of ['Diamond', 'TS7', 'X80']) {
    await selector.getByRole('button', { name: new RegExp(model) }).click();
    await expect(page.getByRole('link', { name: new RegExp('Inspect ' + model) })).toBeVisible();
    await expect(viewer.locator('canvas')).toHaveCount(1);
    await expect(viewer.locator('canvas')).toHaveAttribute('data-model', model.toLowerCase(), { timeout: 60000 });
  }
  expect(errors).toEqual([]);
});

test('homepage orbit keeps moving under a parked pointer without controls', async ({ page }) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?home=1', { waitUntil: 'domcontentloaded' });
  const stage = page.locator('#showroom-3d');
  await expect(stage).toHaveAttribute('data-models-ready', 'true', { timeout: 90000 });
  const canvas = await stage.locator('canvas:visible').boundingBox();
  await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + canvas.height * 0.65);
  const position = () => stage.evaluate(el => {
    const [x, z] = el.dataset.mountPosition.split(',').map(Number);
    return { x, z, time: Number(el.dataset.mountTime) };
  });
  const expectTravel = async () => {
    const { x, z, time } = await position();
    await expect.poll(async () => {
      const next = await position();
      return Math.hypot(next.x - x, next.z - z);
    }, { timeout: 20000 }).toBeGreaterThan(0.3);
  };
  // Compare two moving frames. A frame delta cap can pass a movement-only
  // check while making a full orbit take minutes on a slower renderer.
  await expectTravel();
  const start = await position();
  await expect.poll(async () => (await position()).time - start.time,
    { timeout: 20000 }).toBeGreaterThan(2000);
  const end = await position();
  const angle = (end.time - start.time) * 2 * Math.PI / 44000;
  const expectedX = start.x * Math.cos(angle) + start.z * Math.sin(angle);
  const expectedZ = start.z * Math.cos(angle) - start.x * Math.sin(angle);
  expect(Math.hypot(end.x - expectedX, end.z - expectedZ)).toBeLessThan(0.03);
  await expect(stage.getByRole('button', { name: /pause showroom|rotate showroom/i })).toHaveCount(0);
  await expectTravel();
  // Return to the overview after a close-up. The camera must release the orbit.
  const next = stage.getByRole('button', { name: 'Next product' });
  if (await next.isVisible()) {
    await next.click();
    await expect(stage).toHaveAttribute('data-focused-product', 'x80');
    await stage.getByRole('button', { name: 'Full showroom' }).click();
    await expect(stage).toHaveAttribute('data-focused-product', '');
    await expectTravel();
  }
});
