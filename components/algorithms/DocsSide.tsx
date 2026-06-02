"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import styles from "./algorithms.module.css";

interface Item {
  id: string;
  label: string;
}
interface Group {
  title: string;
  items: Item[];
}

interface Props {
  groups: Group[];
}

// Threshold: a heading is considered "active" once it crosses this many pixels
// from the top of the viewport. 120px gives room for the sticky nav + a bit.
const THRESHOLD = 120;

export function DocsSide({ groups }: Props) {
  // Stable ids array — memoised so the effect dep never changes identity.
  const ids = useMemo(
    () => groups.flatMap((g) => g.items.map((i) => i.id)),
    [groups],
  );
  const [activeId, setActiveId] = useState<string>(ids[0] ?? "");
  // Track whether a click is in progress so the scroll handler doesn't
  // immediately override the optimistic active state.
  const clickedRef = useRef(false);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const findActive = useCallback(() => {
    // Collect all tracked headings with their current top position.
    const positions = ids
      .map((id) => {
        const el = document.getElementById(id);
        if (!el) return null;
        return { id, top: el.getBoundingClientRect().top };
      })
      .filter((x): x is { id: string; top: number } => x !== null);

    // "Active" = the last heading that has scrolled above the threshold.
    // Falls back to the first heading if nothing has crossed it yet.
    const passed = positions.filter((x) => x.top <= THRESHOLD);
    return passed.length > 0
      ? passed[passed.length - 1].id
      : (positions[0]?.id ?? ids[0]);
  }, [ids]);

  useEffect(() => {
    // Set initial active state after mount (headings exist in DOM now).
    setActiveId(findActive());

    const onScroll = () => {
      if (clickedRef.current) return;
      setActiveId(findActive());
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [findActive]);

  const handleClick = (id: string) => {
    // Immediately highlight the clicked item. Suppress the scroll handler for
    // 800ms so it doesn't race and revert to a different heading mid-smooth-scroll.
    setActiveId(id);
    clickedRef.current = true;
    if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
    clickTimerRef.current = setTimeout(() => {
      clickedRef.current = false;
      setActiveId(findActive());
    }, 800);
  };

  return (
    <aside className={styles.side}>
      {groups.map((g) => (
        <div key={g.title} className={styles.sideGroup}>
          <div className={styles.sideTitle}>{g.title}</div>
          {g.items.map((it) => (
            <a
              key={it.id}
              href={`#${it.id}`}
              className={`${styles.sideLink}${
                activeId === it.id ? ` ${styles.sideLinkActive}` : ""
              }`}
              onClick={() => handleClick(it.id)}
            >
              {it.label}
            </a>
          ))}
        </div>
      ))}
    </aside>
  );
}
