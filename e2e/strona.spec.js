import { test as podstawa, expect } from '@playwright/test';
import { foldery } from '../src/data/prace.js';
import { jezyki, teksty, t } from '../src/data/jezyki.js';

// Każdy test pada też wtedy, gdy strona zgłosi błąd skryptu albo nie wczyta pliku
const test = podstawa.extend({
  page: async ({ page }, use) => {
    const bledy = [];
    page.on('pageerror', (e) => bledy.push(e.message));
    page.on('console', (m) => m.type() === 'error' && bledy.push(m.text()));
    page.on('response', (o) => o.status() >= 400 && bledy.push(`${o.status()} ${o.url()}`));
    await use(page);
    expect(bledy).toEqual([]);
  },
});

const sciezka = (j, slug = '') => (j === 'pl' ? '' : j + '/') + (slug && slug + '/');
const telefon = (info) => info.project.name === 'telefon';
const slugi = ['', ...foldery.map((f) => f.slug), 'o-kolekcji', 'kontakt'];
const podpis = (p, j = 'pl') => `${t(p.tytul, j)}${p.autor ? ', ' + p.autor : ''}`;
const galeria = async (page, adres = '') => { await page.goto(adres); await expect(page.locator('#spacer')).toHaveClass(/gotowe/, { timeout: 60_000 }); };
const przewinDo = (page, czesc) => page.evaluate((c) => { const s = document.querySelector('#spacer'); scrollTo(0, c * (s.offsetHeight - document.querySelector('.scena').offsetHeight)); }, czesc);

test('wszystkie podstrony działają, mają treść i mieszczą się na szerokość', async ({ page }) => {
  for (const j of Object.keys(jezyki)) for (const slug of slugi) {
    await test.step(`${j} ${slug || 'start'}`, async () => {
      const o = await page.goto(sciezka(j, slug));
      expect(o.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', j);
      const f = foldery.find((f) => f.slug === slug);
      if (f) {
        await expect(page.locator('main h1')).toHaveText(t(f.tytul, j));
        await expect(page.locator('.strip button')).toHaveCount(f.prace.length);
        await expect.poll(() => page.locator('.strip img').evaluateAll((i) => i.every((x) => x.complete && x.naturalWidth > 0))).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }
});

test('każdy odnośnik na stronie prowadzi do istniejącej podstrony', async ({ page, request, baseURL }) => {
  const kolejka = [baseURL], znane = new Set();
  while (kolejka.length) {
    const u = kolejka.pop(); if (znane.has(u)) continue; znane.add(u);
    const o = await request.get(u); expect(o.status(), u).toBe(200);
    const html = await o.text();
    for (const [, h] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) { const n = new URL(h, u); if (n.protocol.startsWith('http')) { expect(n.origin, 'odnośnik na zewnątrz').toBe(new URL(baseURL).origin); kolejka.push(n.href); } }
  }
  expect(znane.size).toBe(slugi.length * Object.keys(jezyki).length);
});

test('menu prowadzi do folderów, a zmiana języka zostawia na tej samej podstronie', async ({ page }, info) => {
  await page.goto(sciezka('pl', 'rzezby'));
  const otworz = async () => { if (telefon(info)) await page.locator('.m').tap(); };
  await otworz(); if (!telefon(info)) await page.locator('.rozwin').click();
  await expect(page.locator('#sztuka a')).toHaveCount(foldery.length);
  await page.locator('#sztuka a').nth(1).click();
  await expect(page).toHaveURL(new RegExp(`/${foldery[1].slug}/$`));
  for (const j of ['uk', 'en', 'pl']) {
    await otworz();
    await page.locator(`.lang a[lang=${j}]`).click();
    await expect(page.locator('main h1')).toHaveText(t(foldery[1].tytul, j));
  }
});

test('karta pracy: otwieranie, przechodzenie, powiększenie i zamykanie', async ({ page }) => {
  const f = foldery[0], tytul = page.locator('#dt'), karta = page.locator('#dlg');
  await page.goto(sciezka('pl', f.slug));
  await page.locator('.strip button').first().click();
  await expect(karta).toBeVisible();
  await expect(tytul).toHaveText(t(f.prace[0].tytul, 'pl'));
  await expect(page.locator('#dd')).toContainText(f.prace[0].autor);
  await page.locator('#dnext').click(); await expect(tytul).toHaveText(t(f.prace[1].tytul, 'pl'));
  await page.keyboard.press('ArrowLeft'); await expect(tytul).toHaveText(t(f.prace[0].tytul, 'pl'));
  await page.locator('#dprev').click(); await expect(tytul).toHaveText(t(f.prace.at(-1).tytul, 'pl'));
  const szer = () => page.locator('#dimg').evaluate((i) => i.getBoundingClientRect().width), przed = await szer();
  await page.locator('#zoom').click(); expect(await szer()).toBeGreaterThan(przed * 1.5);
  await page.locator('#zoom').click(); expect(await szer()).toBeCloseTo(przed, 0);
  await page.locator('#dclose').click(); await expect(karta).toBeHidden();
  await page.locator('.strip button').nth(1).click(); await expect(karta).toBeVisible();
  await page.keyboard.press('Escape'); await expect(karta).toBeHidden();
});

test('galeria: przewijanie otwiera drzwi, a powrót na górę przywraca wizytówkę', async ({ page }) => {
  await galeria(page);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('.powitanie .przewin')).toHaveText(t(teksty.przewin, 'pl'));
  await page.mouse.move(150, 400);
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 200);
  await expect(page.locator('body')).toHaveClass(/wsrodku/, { timeout: 60_000 });
  await expect(page.locator('.powitanie')).toBeHidden();
  await expect(page.locator('header')).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('body')).not.toHaveClass(/wsrodku/, { timeout: 60_000 });
});

test('przycisk „Wejdź” sam wprowadza za drzwi', async ({ page }) => {
  await galeria(page);
  await page.locator('.otworz').click();
  await expect(page.locator('body')).toHaveClass(/wsrodku/, { timeout: 60_000 });
  await expect(page.locator('#podpis')).toHaveText(t(teksty.zwiedzaj, 'pl'), { timeout: 60_000 });
});

test('malowana ściana wypełnia ekran od brzegu do brzegu, także w niskim i szerokim oknie', async ({ page }, info) => {
  const okna = telefon(info) ? [[344, 882], [390, 844]] : [[1247, 527], [2560, 700], [1920, 1080]];
  await galeria(page);
  for (const [width, height] of okna) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => { const c = document.querySelector('#spacer canvas'), g = c.getContext('webgl2'); spacer(0); const w = [];
      for (const [x, y] of [[2, 2], [2, c.height - 3], [c.width - 3, 2], [c.width - 3, c.height - 3]]) { const p = new Uint8Array(4); g.readPixels(x, y, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); w.push(p[0] + p[1] + p[2] > 60); }
      return Math.abs(c.clientWidth - innerWidth) < 20 && w.every(Boolean); }), { message: `${width}×${height}` }).toBe(true);
    await expect(page.locator('.otworz')).toBeInViewport({ ratio: 1 });
  }
});

test('po zatrzymaniu galeria wraca do pełnej ostrości', async ({ page }) => {
  await galeria(page);
  await page.mouse.move(150, 400);
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 250); await page.waitForTimeout(80); }
  await expect(page.locator('body')).toHaveClass(/wsrodku/, { timeout: 60_000 });
  await expect.poll(() => page.locator('#spacer canvas').evaluate((c) => c.width / c.clientWidth / Math.min(devicePixelRatio, 2)), { timeout: 60_000 }).toBeCloseTo(1, 2);
});

podstawa.describe('spacer bez animacji', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('spacer mija po kolei prace i kończy się na głównym obrazie', async ({ page }) => {
    await galeria(page);
    const widziane = [];
    for (let i = 0; i <= 60; i++) {
      await przewinDo(page, i / 60);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const p = page.locator('#podpis'); if (await p.isVisible() && await p.isEnabled()) { const x = await p.textContent(); if (x !== widziane.at(-1)) widziane.push(x); }
    }
    const [obrazy, kolekcja, rzezby] = foldery.map((f) => f.prace.map((p) => podpis(p)));
    expect(widziane.slice(0, 12)).toEqual([...obrazy.slice(1, 6), ...kolekcja.slice(0, 3), ...rzezby.slice(0, 4)]);
    expect(widziane.at(-1)).toBe(obrazy[0]);
  });

  test('kliknięcie obrazu na ścianie i jego podpisu otwiera kartę', async ({ page }) => {
    await galeria(page);
    const praca = foldery[0].prace[1];
    await przewinDo(page, 3.4 / 18.4); // pierwszy przystanek przy obrazie
    await expect(page.locator('#podpis')).toHaveText(podpis(praca));
    const { width, height } = page.viewportSize();
    // Obrazy wczytują się po sali, więc klikamy, aż płótno zawiśnie
    await expect(async () => { await page.mouse.click(width / 2, height / 2); await expect(page.locator('#dlg')).toBeVisible({ timeout: 1500 }); }).toPass({ timeout: 40_000 });
    await expect(page.locator('#dt')).toHaveText(t(praca.tytul, 'pl'));
    await page.locator('#dclose').click();
    await page.locator('#podpis').click();
    await expect(page.locator('#dt')).toHaveText(t(praca.tytul, 'pl'));
  });

  test('nazwa sali przenosi na jej początek', async ({ page }) => {
    await galeria(page);
    await przewinDo(page, 0.2);
    for (const i of [2, 1, 3]) {
      await page.locator('.sale button').nth(i).click();
      await expect(page.locator('.sale button').nth(i)).toHaveAttribute('aria-current', 'true');
      if (i < 3) await expect(page.locator('#podpis')).toHaveText(podpis(foldery[i].prace[0]));
    }
  });

  test('menu w galerii mieści się na ekranie, także na telefonie w poziomie', async ({ page }, info) => {
    if (telefon(info)) await page.setViewportSize({ width: 780, height: 360 });
    await galeria(page);
    await przewinDo(page, 0.3);
    await expect(page.locator('body')).toHaveClass(/wsrodku/);
    if (telefon(info)) await page.locator('.m').click();
    // Na małym ekranie menu się przewija, więc każda pozycja musi dać się na nim pokazać
    for (const a of await page.locator('nav>a, .lang a').all()) { await a.scrollIntoViewIfNeeded(); await expect(a).toBeInViewport({ ratio: 0.99 }); }
    await page.locator('nav').getByRole('link', { name: t(teksty.kontakt, 'pl'), exact: true }).click();
    await expect(page).toHaveURL(/\/kontakt\/$/);
  });
});

podstawa('bez obsługi 3D zostaje obraz z odnośnikiem do prac', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('');
  await expect(page.locator('#podpis')).toBeHidden();
  await expect(page.locator('.okladka img')).toBeVisible();
  await page.locator('.otworz').click();
  await expect(page).toHaveURL(new RegExp(`/${foldery[0].slug}/$`));
});
