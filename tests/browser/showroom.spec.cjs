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


test('inspect product GLB mesh and material metadata for targeted visual fixes', async ({ page }) => {
  await page.goto('/');
  const inspect = async (url) => page.evaluate(async (assetUrl) => {
    const response = await fetch(assetUrl);
    if (!response.ok) throw new Error('Unable to load ' + assetUrl);
    const bytes = await response.arrayBuffer();
    const view = new DataView(bytes);
    if (view.getUint32(0, true) !== 0x46546c67) throw new Error('Invalid GLB: ' + assetUrl);
    const length = view.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, length)).trim());
    return {
      meshes: (json.meshes || []).map((mesh, index) => ({
        index, name: mesh.name,
        primitives: (mesh.primitives || []).map(primitive => ({
          material: primitive.material,
          mode: primitive.mode,
          attributes: Object.keys(primitive.attributes || {})
        }))
      })),
      materials: (json.materials || []).map((material, index) => ({
        index, name: material.name,
        baseColorFactor: material.pbrMetallicRoughness?.baseColorFactor,
        baseColorTexture: material.pbrMetallicRoughness?.baseColorTexture,
        metallicFactor: material.pbrMetallicRoughness?.metallicFactor,
        roughnessFactor: material.pbrMetallicRoughness?.roughnessFactor,
        emissiveFactor: material.emissiveFactor,
        emissiveTexture: material.emissiveTexture,
        normalTexture: material.normalTexture
      })),
      textures: (json.textures || []).map((texture, index) => ({index, source:texture.source, sampler:texture.sampler})),
      images: (json.images || []).map((image, index) => ({index, name:image.name, mimeType:image.mimeType}))
    };
  }, url);
  const x8 = await inspect('/models/stinnzo-x8.glb');
  const x80 = await inspect('/models/stinnzo-x80.glb');
  console.log('X8 GLB MATERIAL AUDIT', JSON.stringify(x8));
  console.log('X80 GLB MATERIAL AUDIT', JSON.stringify(x80));
  expect(x8.meshes.length).toBeGreaterThan(0);
  expect(x80.meshes.length).toBeGreaterThan(0);
});


test('render decoded X8 and X80 UV layouts for texture-region identification', async ({ page }, info) => {
  await page.goto('/glb-diagnostic');
  await expect(page.getByRole('heading', { name: 'GLB UV diagnostic' })).toBeVisible();
  await expect(page.locator('pre')).toContainText('polySurface11', { timeout: 60000 });
  await expect(page.locator('pre')).toContainText('pCylinder7');
  await page.screenshot({ path: info.outputPath('glb-uv-diagnostic.png'), fullPage: true });
});
