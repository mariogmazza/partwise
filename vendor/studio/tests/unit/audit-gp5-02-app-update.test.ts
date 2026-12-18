// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppFooter } from "@/components/AppFooter";
import { useAppUpdate } from "@/lib/useAppUpdate";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

function HookProbe({ version, enabled }: { version: string; enabled?: boolean }) {
  useAppUpdate(version, enabled);
  return null;
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container = null;
  vi.restoreAllMocks();
});

describe("audit gp5-02: the update check asks no outside site", () => {
  it("does not fetch anything from useAppUpdate, switched on or off", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    container = document.createElement("div");
    root = createRoot(container);
    await act(async () => {
      root!.render(createElement(HookProbe, { version: "1.0.0", enabled: false }));
    });
    await act(async () => {
      root!.render(createElement(HookProbe, { version: "1.0.0", enabled: true }));
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("does not fetch anything from AppFooter", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    container = document.createElement("div");
    root = createRoot(container);
    await act(async () => {
      root!.render(createElement(AppFooter, { version: "1.0.0", updateInfo: null }));
    });
    await act(async () => {
      root!.render(createElement(AppFooter, { version: "1.0.0" }));
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("is never left checking", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() => new Promise<Response>(() => undefined));
    const seen: boolean[] = [];
    function Probe({ enabled }: { enabled: boolean }) {
      seen.push(useAppUpdate("1.0.0", enabled).isChecking);
      return null;
    }
    container = document.createElement("div");
    root = createRoot(container);
    await act(async () => root!.render(createElement(Probe, { enabled: true })));
    await act(async () => root!.render(createElement(Probe, { enabled: false })));
    expect(seen.at(-1)).toBe(false);
  });
});
