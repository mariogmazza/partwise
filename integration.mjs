// Run against a built static site. Uses the browser tooling already installed by the workshop.
import { chromium } from "./vendor/lab/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";
import { preview } from "vite";
const site = await preview({
  preview: { host: "127.0.0.1", port: 4185, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(55000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (text) => {
    console.log(text);
    return page.getByText(text, { exact: true }).first().click();
  };
  const home = () =>
    page.getByRole("button", { name: "Home", exact: true }).click();
  await page.goto("http://127.0.0.1:4185/app.html");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("Pip the robot");
  await page.locator(".lessonBox").waitFor();
  const studio = page.frames().find((f) => f.url().includes("/studio.html"));
  assert(
    studio && (await studio.evaluate(() => !!window.partwiseProjects.current)),
  );
  await home();
  await page.setViewportSize({ width: 1340, height: 900 });
  await click("Meshing gears");
  await page.getByText(/Meshing gears · 1/).waitFor();
  await click("Send to");
  await click("Send to Print prep");
  await page.getByText("Fits your printer", { exact: true }).waitFor();
  await home();
  await click("Sign maker");
  const helper = page
    .frameLocator('iframe[data-workspace="lab"]')
    .frameLocator('iframe[title*="Channel Letters"]');
  await helper.getByText("Start designing", { exact: true }).click();
  await click("Send to");
  await click("Send to Print prep");
  await page.getByText("Split required", { exact: true }).waitFor();
  await click("Continue to split");
  await click("Generate parts");
  await page.getByText("Review parts", { exact: true }).waitFor();
  await page.getByText("Part-03", { exact: true }).waitFor();
  await home();
  await page.context().setOffline(true);
  await page.reload();
  await click("New design");
  await page
    .frameLocator('iframe[data-workspace="studio"]')
    .locator(".layerling-editor")
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Passed mobile lesson, CAD and sign transfer, 3-piece split and offline studio.",
  );
} finally {
  await browser?.close();
  site.httpServer.close();
}
