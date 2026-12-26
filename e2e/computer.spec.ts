import { test, expect, Page } from "@playwright/test";
import { createRequire } from "node:module";
const backendRequire = createRequire(`${process.cwd()}/../parchi/package.json`);
const { RoomStore } = backendRequire("./dist/redis/room-store");

async function title(page: Page, value: string) {
  await page.getByRole("button", { name: "Submit Title" }).click();
  await page.locator("#title").fill(value);
  await page.getByRole("button", { name: "Submit", exact: true }).click();
}
async function fits(page: Page) {
  await expect.poll(() => page.evaluate(() => [
    document.documentElement.scrollWidth - innerWidth,
    document.documentElement.scrollHeight - innerHeight,
  ])).toEqual([0, 0]);
}

test("solo starts blank and leaves the friends name unchanged", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("parchi.name", "Alice"));
  await page.reload();
  const solo = page.getByRole("button", { name: "Play solo", exact: true });
  const name = page.locator("#name");
  await solo.click();
  await expect(name).toHaveValue("");
  await name.fill("Draft");
  await page.keyboard.press("Escape");
  await solo.click();
  await expect(name).toHaveValue("");
  await name.fill("Solo player");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.locator(".attendance")).toContainText("Solo player");
  await page.getByRole("button", { name: "Leave game" }).click();
  await page.getByRole("button", { name: "Join Room" }).click();
  await expect(name).toHaveValue("Alice");
});

test("solo starts with three labeled computers, returns the turn and resumes after reload", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await fits(page);
  await page.getByRole("button", { name: "Play solo", exact: true }).click();
  await page.locator("#name").fill("Solo tester");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page).toHaveURL(/\/lobby$/);
  await expect(page.locator(".attendance").getByRole("img", { name: /computer player/ })).toHaveCount(3);
  await expect(page.locator(".attendance .seat-status")).toHaveText(["Writing…", "Chai", "Dosa", "Mango"]);
  await expect(page.getByRole("button", { name: /Share room/ })).toHaveCount(0);
  await fits(page);
  await title(page, "Notebook");
  await expect(page).toHaveURL(/\/game$/);
  await expect(page.locator(".computer-badge")).toHaveCount(3);
  await fits(page);
  await page.locator("#hand button").first().click();
  await page.getByRole("button", { name: "Pass Card" }).click();
  await expect(page.locator(".turn")).toContainText("thinking");
  // A computer may claim THAPP before the turn comes back, which is valid play.
  await expect.poll(async () => await page.getByRole("dialog").count() > 0 ||
    await page.locator(".game").getAttribute("data-turn") === "mine", { timeout: 12000 }).toBe(true);
  await page.reload();
  await expect(page.locator(".game")).toBeVisible();
  await expect(page.locator(".computer-badge")).toHaveCount(3);
  await fits(page);
});

test("solo shows the result and leaderboard, then rematches without computer votes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Play solo", exact: true }).click();
  await page.locator("#name").fill("Solo winner");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await title(page, "Winning title");
  await expect(page).toHaveURL(/\/game$/);
  const credentials = await page.evaluate(() => JSON.parse(sessionStorage.getItem("parchi.session.v2")!));
  const store = new RoomStore(process.env.TEST_REDIS_URL || "redis://127.0.0.1:6379/15", () => {});
  await store.connect();
  try {
    // A deterministic, valid deal avoids relying on random wins in a browser test.
    await store.update(credentials.roomId, (room: any) => {
      const cards = room.players.flatMap((player: any) => player.hand);
      const winning = cards[0].title;
      room.players[0].hand = cards.filter((card: any) => card.title === winning);
      const rest = cards.filter((card: any) => card.title !== winning).sort((a: any, b: any) => a.title.localeCompare(b.title));
      room.players.slice(1).forEach((player: any, index: number) => {
        player.hand = rest.filter((_: any, card: number) => card % 3 === index);
      });
      room.turn = 0;
      room.computerTasks = [];
      room.version++;
    });
    await expect(page.getByText("Four alike!", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Claim win" }).click();
    await expect(page.getByRole("heading", { name: "Solo winner wins round 1!" })).toBeVisible();
    await expect(page.locator(".winning-slips .slip")).toHaveCount(4);
    await expect(page.locator(".celebration .score-row small").filter({ hasText: "Computer" })).toHaveCount(3);
    await page.getByRole("button", { name: "Play again", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(".room-code")).toContainText("Round 2");
    await expect(page.locator(".seat-bottom .wins")).toHaveText("1");
  } finally { await store.close(); }
});

test("two friends explicitly start with computers and a human disconnect pauses play", async ({ browser }) => {
  const host = await browser.newPage({ viewport: { width: 320, height: 568 } });
  const friend = await browser.newPage();
  try {
    await host.goto("/");
    await host.getByRole("button", { name: "Create Room" }).click();
    await host.locator("#name").fill("Host");
    await host.getByRole("dialog").getByRole("button", { name: "Create Room" }).click();
    const code = await host.locator(".attendance span.font-mono").innerText();
    await friend.goto(`/?join=${code}`);
    await friend.locator("#name").fill("Friend");
    await friend.getByRole("dialog").getByRole("button", { name: "Join Room" }).click();
    await expect(host.locator(".seat-status")).toHaveText(["Writing…", "Writing…"]);
    await host.getByRole("button", { name: "Submit Title" }).click();
    await expect(host.getByRole("dialog")).not.toContainText("Pick a unique title, like Chai or Dosa.");
    await host.locator("#title").fill("Host title");
    await host.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(host.locator(".attendance .seat-status").first()).toHaveText("Host title");
    await expect(friend.locator(".attendance .seat-status").first()).toHaveText("Host title");
    await expect(host.locator(".seat-status").nth(1)).toHaveText("Writing…");
    await expect(host.locator(".attendance")).not.toContainText("✓ Ready");
    await expect(host.getByRole("button", { name: "Start now" })).toBeDisabled();
    await title(friend, "Friend title");
    await expect(host.locator(".attendance .seat-status").nth(1)).toHaveText("Friend title");
    await expect(host.getByRole("button", { name: "Start now" })).toBeEnabled();
    await expect(host.getByText("2 computer players will fill the table.")).toBeVisible();
    await fits(host);
    await expect(friend.getByRole("button", { name: "Start now" })).toHaveCount(0);
    await host.getByRole("button", { name: "Start now" }).click();
    await expect(host).toHaveURL(/\/game$/);
    await expect(friend).toHaveURL(/\/game$/);
    await expect(host.locator(".computer-badge")).toHaveCount(2);
    await friend.close();
    await expect(host.getByRole("status")).toContainText("Paused");
    await expect(host.locator(".computer-badge")).toHaveCount(2);
  } finally {
    await host.close();
    if (!friend.isClosed()) await friend.close();
  }
});
