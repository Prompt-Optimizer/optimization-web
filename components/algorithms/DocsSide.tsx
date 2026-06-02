"use client";

import { useEffect, useState } from "react";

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

export function DocsSide({ groups }: Props) {
  const ids = groups.flatMap((g) => g.items.map((i) => i.id));
  const [activeId, setActiveId] = useState<string>(ids[0]);

  useEffect(() => {
    const headings = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setActiveId(e.target.id);
            break;
          }
        }
      },
      { rootMargin: "-30% 0% -60% 0%" },
    );

    headings.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);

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
            >
              {it.label}
            </a>
          ))}
        </div>
      ))}
    </aside>
  );
}
