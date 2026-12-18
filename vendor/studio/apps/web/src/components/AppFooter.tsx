"use client";

import type { ReactNode } from "react";
import { useSimpleMode } from "@/lib/useSimpleMode";
import { SOURCE_CODE_URL, type AppUpdateInfo } from "@/lib/appUpdate";
import { InstallAppHint } from "@/components/InstallAppHint";
import { PenHoverTips } from "@/components/PenHoverTips";

export { SOURCE_CODE_URL };

/**
 * Partwise's own page with the licenses, the copyright notices, the warranty
 * disclaimer and the download of the corresponding source. It is part of the
 * same site, so the footer leads to nothing outside Partwise.
 */
export const LICENSES_URL = "/licenses.html";

function joinWithDots(items: ReactNode[]) {
  return items
    .filter(Boolean)
    .flatMap((item, index) =>
      index === 0
        ? [item]
        : [
            <span className="dashboard-legal-dot" aria-hidden="true" key={`dot-${index}`}>
              &middot;
            </span>,
            item,
          ],
    );
}

/**
 * The same line on the start page and under the work area. In the editor it
 * sits as a narrow band at the bottom edge, so it gets a second class there.
 */
export function AppFooter({
  variant = "dashboard",
  showHoverHints,
  hoverHintsSkip,
}: {
  variant?: "dashboard" | "editor";
  version: string;
  showHoverHints?: boolean;
  hoverHintsSkip?: (element: Element) => boolean;
  updateInfo?: AppUpdateInfo | null;
  onBugReport?: () => void;
  onShowWelcome?: () => void;
  onShowAnnouncement?: () => void;
}) {
  const simpleMode = useSimpleMode();
  if (simpleMode) return null;

  return (
    <>
      {variant === "editor" ? <InstallAppHint variant="editor" /> : null}
      {variant === "editor" && showHoverHints !== false ? <PenHoverTips skip={hoverHintsSkip} /> : null}
      <footer className={variant === "editor" ? "dashboard-legal editor-legal" : "dashboard-legal"}>
        <div className="dashboard-legal-group">
          {joinWithDots([<span key="name">Partwise Design studio</span>])}
        </div>
        <div className="dashboard-legal-group">
          {joinWithDots([
            <a href={LICENSES_URL} target="_blank" rel="noreferrer" key="licenses" title="Licenses, copyright notices and source code">
              Licenses &amp; source
            </a>,
          ])}
        </div>
      </footer>
    </>
  );
}
