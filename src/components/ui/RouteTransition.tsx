"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

/**
 * Brand wipe between pages: on every route change three panels slide away to
 * reveal the new page. Pure CSS transform animation (compositor only), keyed by
 * a counter so it restarts on each navigation; nothing runs on first load.
 */
export default function RouteTransition() {
  const pathname = usePathname();
  const [state, setState] = useState({ path: pathname, n: 0 });
  if (state.path !== pathname) setState({ path: pathname, n: state.n + 1 });
  if (state.n === 0) return null;

  return (
    <div key={state.n} className="route-wipe pointer-events-none fixed inset-0 z-[150]" aria-hidden="true">
      <span className="route-panel route-panel--a" />
      <span className="route-panel route-panel--b" />
      <span className="route-panel route-panel--c">
        <svg viewBox="0 0 32 32" className="route-mark size-14" fill="none">
          <rect width="32" height="32" rx="9" fill="#fff" fillOpacity="0.16" />
          <path d="M9 10h14M9 16h10M9 22h14" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </span>
    </div>
  );
}
