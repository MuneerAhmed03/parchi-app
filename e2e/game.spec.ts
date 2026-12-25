import { test, expect, Page } from "@playwright/test";

async function fitsScreen(page: Page) {
  await expect.poll(() => page.evaluate(() => [
    document.documentElement.scrollWidth - innerWidth,
    document.documentElement.scrollHeight - innerHeight,
  ])).toEqual([0, 0]);
}

async function enter(page: Page, name: string, code?: string) {
  await page.goto(code ? `/?join=${code}` : "/");
  if (!code) await page.getByRole("button", { name: "Create Room" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("#name").fill(name);
  await dialog
    .getByRole("button", { name: code ? "Join Room" : "Create Room" })
    .click();
  await expect(page).toHaveURL(/\/lobby$/);
}

test("desktop uses the full notebook for entry and attendance", async ({ page }) => {
  await page.setViewportSize({ width: 1852, height: 1030 });
  await page.goto("/");
  await expect(page.locator(".cover")).toHaveCSS("display", "grid");
  await fitsScreen(page);
  expect((await page.locator(".cover").boundingBox())!.width).toBeGreaterThan(1300);
  await enter(page, "Alice");
  await expect(page.locator(".register")).toHaveCSS("display", "grid");
  await fitsScreen(page);
  expect((await page.locator(".register").boundingBox())!.width).toBeGreaterThan(1300);
  await page.getByRole("button", { name: "Leave Room" }).click();
  await expect(page.locator(".cover")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Join Room" }).click();
  await expect(page.locator("#name")).toHaveValue("Alice");
});

test("copies the invite with and without clipboard.writeText", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await enter(page, "Alice");
  const code = await page.locator(".attendance span.font-mono").innerText();
  const share = page.getByRole("button", { name: `Share room ${code}`, exact: true });
  await expect(share).toHaveText(code);
  await expect(share.locator("svg")).toHaveCount(1);
  await expect(page.locator(".book-header")).not.toContainText(code);
  await share.click();
  const link = await page.getByLabel("Invitation link").inputValue();
  const copy = page.getByRole("button", { name: "Copy link" });
  await copy.click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  await expect(page.getByRole("dialog").getByRole("status")).toHaveCount(0);
  await page.evaluate(async () => {
    await navigator.clipboard.writeText("before fallback");
    Object.defineProperty(navigator.clipboard, "writeText", { value: undefined });
  });
  await copy.click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  await expect(page.getByRole("dialog").getByRole("status")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Leave Room" }).click();
  await expect(page.locator(".cover")).toBeVisible();
});

test("four tabs deal, pass, restore on reload and leave for a different room", async ({
  browser,
}) => {
  const pages = await Promise.all(
    [320, 390, 768, 1280].map((width) =>
      browser.newPage({ viewport: { width, height: width === 320 ? 568 : 844 } }),
    ),
  );
  const host = pages[0];
  try {
    await enter(host, "Alice");
    const code = await host.locator("span.font-mono").innerText();
    await fitsScreen(host);
    await host.getByRole("button", { name: "Share room" }).click();
    await expect(host.getByLabel("Invitation link")).toHaveValue(`http://127.0.0.1:13000/?join=${code}`);
    await expect(host.locator('svg:has(title:text("Scan to join this room"))')).toBeVisible();
    await host.keyboard.press("Escape");
    for (const [index, page] of pages.slice(1).entries())
      await enter(page, `Friend ${index}`, code);
    await Promise.all(
      pages.map(async (page, index) => {
        await page.getByRole("button", { name: /Submit Title/ }).click();
        await page.locator("#title").fill(`Fruit ${index}`);
        await page.getByRole("button", { name: "Submit", exact: true }).click();
        await expect(page).toHaveURL(/\/game$/);
        await expect(page.locator("#hand > .relative")).toHaveCount(4);
      }),
    );
    const firstSlip = host.locator("#hand button").first();
    await expect(host.locator(".seat .sticker")).toHaveCount(4);
    await expect(host.locator(".game")).toHaveAttribute("data-turn", "mine");
    await expect(host).toHaveTitle(/Your turn!/);
    await host.getByRole("button", { name: "Mute sounds" }).click();
    await expect(host.getByRole("button", { name: "Enable sounds" })).toBeVisible();
    await expect(pages[3].locator(".game")).toHaveCSS("display", "grid");
    await expect(host.locator(".game")).toHaveCSS("display", "flex");
    await fitsScreen(host);
    await firstSlip.click();
    await expect(firstSlip).toHaveAttribute("aria-pressed", "true");
    await expect(host.getByRole("button", { name: "Pass Card" })).toContainText("Friend 0");
    await firstSlip.click();
    await expect(firstSlip).toHaveAttribute("aria-pressed", "false");
    await expect(host.locator("#hand [aria-pressed=true]")).toHaveCount(0);
    await firstSlip.click();
    await host.getByRole("button", { name: "Pass Card" }).click();
    await expect(host.locator("#hand > .relative")).toHaveCount(3);
    await expect(pages[1].locator("#hand > .relative")).toHaveCount(5);
    await expect(host.locator(".game")).toHaveAttribute("data-turn", "theirs");
    await expect(pages[1].locator(".seat-bottom")).toHaveAttribute("aria-current", "true");
    await expect(host).not.toHaveTitle(/Your turn!/);
    await expect(pages[1]).toHaveTitle(/Your turn!/);
    for (const page of pages) {
      await expect(page.locator(".seat[aria-current=true]")).toHaveCount(1);
      await fitsScreen(page);
      await expect(page.locator("footer button")).toBeInViewport({ ratio: 1 });
    }
    const hand = await host.locator("#hand > .relative").allTextContents();
    await host.reload();
    await expect(host.locator("#hand > .relative")).toHaveCount(3);
    expect(await host.locator("#hand > .relative").allTextContents()).toEqual(
      hand,
    );
    for (let step = 1; step <= 16; step++) {
      const player = pages[step % 4];
      await expect(
        player.getByText("Your Turn!", { exact: true }),
      ).toBeVisible();
      const cards = player.locator("#hand > .relative");
      const titles = await cards.allTextContents();
      const choice = titles.findIndex((title) =>
        player === host ? title !== "Fruit 0" : title === "Fruit 0",
      );
      if (player === host && choice < 0) break;
      if (player === pages[3]) {
        await player.keyboard.press(String(Math.max(0, choice) + 1));
        await expect(cards.nth(Math.max(0, choice))).toHaveAttribute("aria-pressed", "true");
        await player.keyboard.press("Enter");
      } else {
        await cards.nth(Math.max(0, choice)).click();
        await player.getByRole("button", { name: "Pass Card" }).click();
      }
    }
    await host.getByRole("button", { name: "Claim win" }).click();
    await expect(host.locator(".celebration .victory")).toHaveText("THAPP!");
    await expect(host.getByText("Leaderboard", { exact: true })).toBeVisible();
    await expect(host.getByRole("heading", { name: "Alice wins round 1!" })).toBeFocused();
    for (const page of pages)
      await expect(page.getByRole("dialog")).toContainText("Alice");
    await expect(pages[1].locator(".winning-slips .slip")).toHaveText(Array(4).fill("Fruit 0"));
    await expect(host.locator(".winning-mascot .sticker")).toHaveAttribute("aria-label", "Cat");
    await host.getByRole("button", { name: /Vote for rematch/ }).click();
    await host.getByRole("button", { name: /Undo vote/ }).click();
    await expect(host.getByRole("button", { name: /Vote for rematch/ })).toContainText("0/4");
    await Promise.all(pages.map(page => page.getByRole("button", { name: /Vote for rematch/ }).click()));
    for (const page of pages) {
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.locator("#hand > .relative")).toHaveCount(4);
    }
    await host.reload();
    await expect(host.locator(".seat-bottom .wins")).toHaveText("1");
    await expect(host.locator(".room-code")).toContainText("Round 2");
    await host.locator("button:has(svg.lucide-log-out)").click();
    await host.getByRole("button", { name: "Yes" }).click();
    await expect(host).toHaveURL("http://127.0.0.1:13000/");
    await expect(pages[1].getByRole("status")).toContainText("Paused");
    await enter(host, "New host");
    await expect(host.locator("span.font-mono")).not.toHaveText(code);
    await host.getByRole("button", { name: "Leave Room" }).click();
    await expect(host).toHaveURL("http://127.0.0.1:13000/");
  } finally {
    await Promise.all(pages.map((page) => page.close()));
  }
});
