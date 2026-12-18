// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useWhatsNew, useWhatsNewEntries, type WhatsNewEntries, type WhatsNewView } from "@/lib/useWhatsNew";
import { loadWhatsNew } from "@/lib/whatsNew";
import { WHATS_NEW } from "@/lib/whatsNewEntries";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// The list of updates is fetched when it is needed instead of riding along in the first load of the start page and
// the editor: what the start page shows has to stay the same as when the entries were there from the start.
let root: Root | null = null;
let container: HTMLDivElement | null = null;
let seen: WhatsNewView | null = null;

function Probe({ current }: { current: string }) {
  seen = useWhatsNew(current).view;
  return null;
}

async function mount(current: string) {
  container = document.createElement("div");
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(Probe, { current }));
  });
  await act(async () => {
    await loadWhatsNew();
  });
}

beforeEach(() => {
  window.localStorage.clear();
  seen = null;
});

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container = null;
});

describe("useWhatsNew with the entries fetched on demand", () => {
  it("loads the same entries the module holds", async () => {
    expect(await loadWhatsNew()).toBe(WHATS_NEW);
  });

  it("shows nothing while the list is empty", async () => {
    expect(WHATS_NEW).toEqual([]);
    window.localStorage.setItem("layerling.lastSeenVersion", "0.0.1");
    await mount("0.0.2");
    expect(seen).toBeNull();
  });

  it("gives the entries on the first draw once they were fetched", async () => {
    await loadWhatsNew();
    let first: WhatsNewEntries | null = null;
    function Entries() {
      const state = useWhatsNewEntries();
      first ??= state;
      return null;
    }
    container = document.createElement("div");
    root = createRoot(container);
    act(() => {
      root!.render(createElement(Entries));
    });
    expect(first).toEqual({ all: WHATS_NEW, status: "ready" });
  });
});
