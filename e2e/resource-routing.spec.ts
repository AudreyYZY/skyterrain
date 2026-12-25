import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const SILENCE_B64 = readFileSync("e2e/fixtures/silence-90s.mp3").toString("base64");

async function mockTts(page: Page): Promise<() => number> {
  let requests = 0;
  await page.route("**/api/tts", async (route) => {
    requests += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ audio: SILENCE_B64, wordBoundaries: [] }),
    });
  });
  return () => requests;
}

test("city and terrain deep links restore content without replaying TTS", async ({ page }) => {
  const ttsRequests = await mockTts(page);

  await page.goto("/travel/city/kuressaare");
  await expect(page).toHaveURL(/\/travel\/city\/kuressaare$/);
  await expect(page.getByTestId("reading-title")).toContainText("库雷萨雷");
  await page.waitForTimeout(500);
  expect(ttsRequests()).toBe(0);

  await page.goto("/study/terrain/saaremaa");
  await expect(page).toHaveURL(/\/study\/terrain\/saaremaa$/);
  await expect(page.getByTestId("reading-title")).toHaveText("萨列马岛");
  await page.waitForTimeout(500);
  expect(ttsRequests()).toBe(0);
});

test("route deep link selects a route but never starts a flight", async ({ page }) => {
  const ttsRequests = await mockTts(page);
  await page.goto("/route/tll-ure");

  await expect(page).toHaveURL(/\/route\/tll-ure$/);
  await expect(page.getByTestId("journey-toggle")).toContainText("塔林 — 库雷萨雷");
  await expect(page.getByTestId("journey-start")).toBeVisible();
  await expect(page.getByTestId("flyover-name")).toHaveCount(0);
  await expect(page.getByTestId("route-panel")).toHaveCount(0);
  expect(ttsRequests()).toBe(0);
});

test("resource clicks update URL and browser history restores the matching panel", async ({ page }) => {
  await mockTts(page);
  await page.goto("/travel/city/kuressaare");
  await expect(page.getByTestId("reading-title")).toContainText("库雷萨雷");

  await page.getByTestId("rail-toggle").click();
  await page.getByTestId("rail-search").fill("塔林");
  await page.getByTestId("rail-result").first().click();
  await expect(page).toHaveURL(/\/travel\/city\/tallinn$/);
  await expect(page.getByTestId("reading-title")).toHaveText("塔林");

  await page.goBack();
  await expect(page).toHaveURL(/\/travel\/city\/kuressaare$/);
  await expect(page.getByTestId("reading-title")).toContainText("库雷萨雷");

  await page.goForward();
  await expect(page).toHaveURL(/\/travel\/city\/tallinn$/);
  await expect(page.getByTestId("reading-title")).toHaveText("塔林");
});

test("country overview, 404, and content API expose stable resources", async ({ page, request }) => {
  await page.goto("/travel/country/estonia");
  await expect(page.getByTestId("reading-title")).toHaveText("爱沙尼亚");

  const api = await request.get("/api/content/city/kuressaare?locale=en-US");
  expect(api.ok()).toBe(true);
  const payload = await api.json();
  expect(payload).toMatchObject({ id: "kuressaare", type: "city", nameEn: "Kuressaare (Saaremaa)" });

  await page.goto("/travel/city/not-a-real-city");
  await expect(page.getByRole("heading", { name: "没有找到这个地理资源" })).toBeVisible();
});
