"use client";

import { useEffect, useRef } from "react";

import type { ConsoleLine } from "@/lib/types";

import styles from "./optimizer.module.css";

interface Props {
  lines: ConsoleLine[];
}

/**
 * Auto-scrolling event log. `line.html` is built in useOptimization with our
 * own spans (no user input), so dangerouslySetInnerHTML is safe.
 */
export function LiveConsole({ lines }: Props) {
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [lines]);

  return (
    <div className={styles.console}>
      <div className={styles.consoleHead}>
        <span>events · sse</span>
        <span>{lines.length} events</span>
      </div>
      <div ref={bodyRef} className={styles.consoleBody}>
        {lines.map((l) => (
          <span key={l.id} className={styles.consoleLine}>
            <span className="ts">{l.ts}</span>
            <span dangerouslySetInnerHTML={{ __html: l.html }} />
          </span>
        ))}
      </div>
    </div>
  );
}
