import { test, expect, Page } from '@playwright/test';

async function enter(page: Page, name: string, code?: string) {
  await page.goto(code ? `/?join=${code}` : '/');
  if (!code) await page.getByRole('button',{name:'Create Room'}).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('#name').fill(name);
  await dialog.getByRole('button',{name:code ? 'Join Room' : 'Create Room'}).click();
  await expect(page).toHaveURL(/\/lobby$/);
}

test('four tabs deal, pass, restore on reload and leave for a different room',async ({browser}) => {
  const pages = await Promise.all(['A','B','C','D'].map(() => browser.newPage()));
  const host = pages[0];
  try {
    await enter(host,'Alice');
    const code = await host.locator('span.font-mono').innerText();
    for (const [index,page] of pages.slice(1).entries()) await enter(page,`Friend ${index}`,code);
    await Promise.all(pages.map(async (page,index) => {
      await page.getByRole('button',{name:/Submit Title/}).click();
      await page.locator('#title').fill(`Fruit ${index}`);
      await page.getByRole('button',{name:'Submit',exact:true}).click();
      await expect(page).toHaveURL(/\/game$/);
      await expect(page.locator('#hand > .relative')).toHaveCount(4);
    }));
    await host.locator('#hand > .relative').first().click();
    await host.getByRole('button',{name:'Pass Card'}).click();
    await expect(host.locator('#hand > .relative')).toHaveCount(3);
    await expect(pages[1].locator('#hand > .relative')).toHaveCount(5);
    const hand = await host.locator('#hand > .relative').allTextContents();
    await host.reload();
    await expect(host.locator('#hand > .relative')).toHaveCount(3);
    expect(await host.locator('#hand > .relative').allTextContents()).toEqual(hand);
    await host.locator('button:has(svg.lucide-log-out)').click();
    await host.getByRole('button',{name:'Yes'}).click();
    await expect(host).toHaveURL('http://127.0.0.1:13000/');
    await expect(pages[1].getByRole('status')).toContainText('Paused');
    await enter(host,'New host');
    await expect(host.locator('span.font-mono')).not.toHaveText(code);
    await host.getByRole('button',{name:'Leave Room'}).click();
    await expect(host).toHaveURL('http://127.0.0.1:13000/');
  } finally { await Promise.all(pages.map(page => page.close())); }
});
