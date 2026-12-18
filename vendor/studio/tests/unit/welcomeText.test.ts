// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { WelcomeGuideBody } from "@/components/WelcomeGuide";
import { setLanguage, t } from "@/lib/i18n";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;

afterEach(async () => {
  if (root) {
    act(() => root!.unmount());
    root = null;
  }
  document.body.innerHTML = "";
  await setLanguage("en", false);
});

describe("the start page's welcome text", () => {
  it("names only Partwise and links to no outside site", async () => {
    for (const language of ["en", "de"] as const) {
      await setLanguage(language, false);
      const host = document.createElement("div");
      document.body.appendChild(host);
      root = createRoot(host);
      act(() => root!.render(createElement(WelcomeGuideBody, { tr: (key) => t(key) })));
      const text = host.textContent ?? "";
      expect(text, language).toContain("Partwise");
      expect(text, language).not.toMatch(/tinkercad|layerling|facebook/i);
      for (const a of host.querySelectorAll("a")) expect(a.getAttribute("href") ?? "", language).not.toMatch(/^https?:/);
      act(() => root!.unmount());
      root = null;
      host.remove();
    }
  });
});
