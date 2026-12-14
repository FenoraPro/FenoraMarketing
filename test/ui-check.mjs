/**
 * Optional browser check. It is not part of `npm test` because it needs
 * Playwright and a running server.
 *
 *   node test/ui-check.mjs http://127.0.0.1:3003 testpass
 *
 * It signs in, connects both demo accounts, creates a draft and publishes it.
 */
import { chromium } from "playwright";

const base = process.argv[2] || "http://127.0.0.1:3003";
const password = process.argv[3] || "testpass";

const browser = await chromium.launch();
const page = await browser.newPage();
page.on("dialog", (dialog) => dialog.accept());
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(String(error)));

const result = { steps: [], errors };

try {
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  result.title = await page.title();

  await page.fill("#password", password);
  await page.click('#login-form button[type="submit"]');
  await page.waitForSelector("#app:not([hidden])", { timeout: 10000 });
  result.steps.push("signed in");

  await page.click("nav button[data-view=accounts]");
  await page.waitForSelector("#accounts-view:not([hidden])");
  await page.click('#accounts a[href="/api/auth/facebook/start"]');
  await page.waitForURL(/connected=facebook/, { timeout: 15000 });
  await page.waitForSelector("#app:not([hidden])");
  result.steps.push("facebook connected");

  await page.click("nav button[data-view=accounts]");
  await page.waitForSelector("#accounts-view:not([hidden])");
  await page.click('#accounts a[href="/api/auth/instagram/start"]');
  await page.waitForURL(/connected=instagram/, { timeout: 15000 });
  await page.waitForSelector("#app:not([hidden])");
  result.steps.push("instagram connected");

  await page.click("nav button[data-view=accounts]");
  await page.waitForSelector("#accounts-view:not([hidden])");
  result.accounts = (await page.textContent("#accounts")).replace(/\s+/g, " ").trim();

  await page.click("nav button[data-view=posts]");
  await page.click("#new");
  await page.fill("#f-name", "Demo post");
  await page.fill("#f-facebook", "Facebook text from the UI.");
  await page.fill("#f-instagram", "Instagram caption from the UI.");
  await page.fill("#f-image", "https://fenora.pro/images/desk-crm.jpg");
  await page.fill("#f-alt", "A desk with the Fenora workspace");
  await page.click('#composer button[type="submit"]');
  await page.waitForSelector("#list .post", { timeout: 10000 });
  result.draftStatus = await page.textContent("#list .post .status");
  result.steps.push("draft saved");

  await page.click('#list .post button:has-text("Edit")');
  await page.waitForSelector("#composer:not([hidden])");
  await page.fill("#f-facebook", "Facebook text after the edit.");
  await page.click('#composer button[type="submit"]');
  await page.waitForFunction(
    () => document.querySelector("#notice")?.textContent === "Changes saved.",
    null,
    { timeout: 10000 },
  );
  result.steps.push("draft edited");

  await page.click('#list .post button:has-text("Publish")');
  await page.waitForFunction(
    () => document.querySelector("#notice")?.textContent === "Published.",
    null,
    { timeout: 20000 },
  );
  result.notice = await page.textContent("#notice");
  result.status = await page.textContent("#list .post .status");
  result.results = (await page.textContent("#list .post .results"))
    .replace(/\s+/g, " ")
    .trim();
  result.steps.push("published");

  await page.screenshot({
    path: process.argv[4] || "ui.png",
    fullPage: true,
  });
} catch (error) {
  result.failure = String(error);
  result.body = (await page.textContent("body").catch(() => ""))
    .replace(/\s+/g, " ")
    .slice(0, 600);
}

await browser.close();
console.log(JSON.stringify(result, null, 2));
