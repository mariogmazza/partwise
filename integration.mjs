// Run against a built static site. Uses the browser tooling already installed by the workshop.
import { chromium } from "./vendor/lab/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";
import { preview } from "vite";
const site = await preview({
  preview: { host: "127.0.0.1", port: 4185, strictPort: true },
});
let browser, page;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--enable-unsafe-swiftshader"],
  });
  page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    colorScheme: "light",
  });
  // Cold CAD engines can take longer on a constrained touch device. The app
  // itself offers a 90-second start window; do not fail the test before it.
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (text) => {
    console.log(text);
    const target = page.getByText(text, { exact: true }).filter({ visible: true }).first();
    return page.viewportSize().width <= 655 ? target.tap() : target.click();
  };
  const home = () =>
    page.getByRole("button", { name: "Home", exact: true }).click();
  await page.goto("http://127.0.0.1:4185/app.html");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  // Every catalogue entry remains discoverable on phone, tablet and desktop.
  for (const [width, height] of [[320, 720], [390, 844], [820, 1180], [1340, 900]]) {
    await page.setViewportSize({ width, height });
    await page.getByText("All tools", { exact: true }).filter({ visible: true }).first().click();
    const tools = page.getByRole("dialog", { name: "All tools" });
    assert(await tools.isVisible());
    const count = await tools.locator(".pwTools button").count();
    assert.equal(count, 25, `Unexpected tool count at ${width}px`);
    const categories = tools.getByRole("group", { name: "Tool categories" });
    let total = 0;
    for (const name of ["3D & CAD", "Creative", "Spaces", "Make & print", "Learn"]) {
      await categories.getByRole("button", { name, exact: true }).click();
      total += await tools.locator(".pwTools button").count();
    }
    assert.equal(total, count, `Tool category coverage at ${width}px`);
    await tools.getByRole("textbox", { name: "Search all tools" }).fill("mesh step");
    await tools.getByRole("button", { name: /Mesh to STEP/ }).waitFor();
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    const size = await tools.boundingBox();
    assert(size.x >= -1 && size.x + size.width <= width + 1);
    if (width <= 655) {
      const categoryRects = await categories.locator("button").evaluateAll(buttons => buttons.map(b => { const r = b.getBoundingClientRect(); return [r.left, r.right, r.height]; }));
      assert(categoryRects.every(([left, right, height]) => left >= 0 && right <= width + 1 && height >= 44));
    }
    await tools.getByRole("button", { name: "Close" }).click();
  }
  await page.setViewportSize({ width: 1340, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByText("All tools", { exact: true }).filter({ visible: true }).first().click();
  const motionDialog = page.getByRole("dialog", { name: "All tools" });
  assert.equal(await motionDialog.evaluate(el => getComputedStyle(el).animationName), "none");
  await motionDialog.getByRole("button", { name: "Close" }).click();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await click("Quick start guide");
  await page.getByRole("heading", { name: "Partwise guide" }).waitFor();
  await page.getByRole("dialog", { name: "Partwise guide" }).getByRole("button", { name: "Close" }).click();
  await home();
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Pip the robot");
  await page.locator(".lessonBox").waitFor();
  const studio = page.frames().find((f) => f.url().includes("/studio.html"));
  assert(
    studio && (await studio.evaluate(() => !!window.partwiseProjects.current)),
  );
  const studioTheme = await studio.evaluate(() => ({ font: getComputedStyle(document.body).fontFamily, accent: getComputedStyle(document.documentElement).getPropertyValue("--primary").trim() }));
  assert(studioTheme.font.includes("Inter"));
  assert.equal(studioTheme.accent, "#245fef");
  await home();
  await page.setViewportSize({ width: 820, height: 1180 });
  await click("Meshing gears");
  await page.getByText(/Meshing gears · 1/).waitFor();
  // Exercise the real shell transfer with a deliberately delayed sculpt save.
  const workshop = page.frames().find((f) => f.url().includes("/workshop/index.html"));
  assert(workshop);
  const workshopTheme = await workshop.evaluate(() => ({font: getComputedStyle(document.body).fontFamily, accent: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()}));
  assert(workshopTheme.font.includes("Inter"));
  assert.equal(workshopTheme.accent, "#245fef");
  await workshop.evaluate(() => {
    const app = window.__app;
    const exportModel = window.JS3D.export;
    const leave = app.chisel.leave;
    let saved = false;
    app.mode = "chisel";
    app.chisel.leave = async () => {
      await new Promise((resolve) => setTimeout(resolve, 350));
      saved = true;
    };
    window.JS3D.export = async (...args) => {
      if (!saved) throw Error("Export started before the sculpt was saved");
      window.JS3D.export = exportModel;
      app.chisel.leave = leave;
      return exportModel(...args);
    };
  });
  await click("Send to");
  await click("Send to Print prep");
  await page.getByText("Fits your printer", { exact: true }).waitFor();
  await home();
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Sign maker");
  const helper = page
    .frameLocator('iframe[data-workspace="lab"]')
    .frameLocator('iframe[title*="Channel Letters"]');
  await helper.getByText("Start designing", { exact: true }).tap();
  await page.getByRole("button", { name: "Send to", exact: true }).tap();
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
} catch (error) {
  if (page) {
    console.error("Visible shell:", (await page.locator("body").innerText().catch(()=>"")).slice(0, 1600));
    if (process.env.PARTWISE_FAILURE_SCREENSHOT) await page.screenshot({path: process.env.PARTWISE_FAILURE_SCREENSHOT, timeout: 15000}).catch(()=>{});
  }
  throw error;
} finally {
  await browser?.close();
  site.httpServer.close();
}
