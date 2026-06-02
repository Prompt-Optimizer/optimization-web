"use client";

import Link from "next/link";
import { useState } from "react";

import styles from "./dashboard.module.css";

type Status = "pending" | "completed" | "failed";

interface Run {
  id: string;
  prompt: string;
  evalType: string;
  winner: string;
  started: string;
  score: number;
  cost: number;
  status: Status;
  starred: boolean;
}

interface Props {
  runs: Run[];
}

const PILL_CLASS: Record<Status, string> = {
  pending: styles.pillPending,
  completed: styles.pillCompleted,
  failed: styles.pillFailed,
};

export function RunsTable({ runs }: Props) {
  const [stars, setStars] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(runs.map((r) => [r.id, r.starred])),
  );

  const toggleStar = (id: string) =>
    setStars((s) => ({ ...s, [id]: !s[id] }));

  return (
    <div className={styles.runs}>
      <div className={styles.headRow}>
        <span />
        <span>run · prompt</span>
        <span className={styles.hideSm}>eval</span>
        <span className={styles.hideSm}>winner</span>
        <span className={styles.hideSm}>started</span>
        <span className={styles.num}>score</span>
        <span className={styles.num}>cost</span>
        <span>status</span>
        <span />
      </div>

      {runs.map((r) => {
        const on = stars[r.id];
        return (
          <Link
            key={r.id}
            href={`/app?run=${r.id}`}
            className={styles.row}
            style={{ color: "inherit", textDecoration: "none" }}
          >
            <button
              type="button"
              className={`${styles.star}${on ? ` ${styles.starOn}` : ""}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleStar(r.id);
              }}
              aria-label={on ? "unstar" : "star"}
            >
              {on ? "★" : "☆"}
            </button>
            <div style={{ overflow: "hidden" }}>
              <div className={styles.id}>{r.id}</div>
              <div
                className={`${styles.label} faint`}
                style={{ fontSize: 11.5 }}
              >
                {r.prompt}
              </div>
            </div>
            <span className={styles.hideSm}>
              <span className="chip">{r.evalType}</span>
            </span>
            <span className={styles.hideSm}>
              {r.winner === "—" ? <span className="faint">—</span> : r.winner}
            </span>
            <span className={styles.hideSm}>{r.started}</span>
            <span className={styles.num}>
              {r.score === 0 ? (
                <span className="faint">—</span>
              ) : (
                r.score.toFixed(3)
              )}
            </span>
            <span className={styles.num}>
              {r.cost === 0 ? (
                <span className="faint">—</span>
              ) : (
                `$${r.cost.toFixed(4)}`
              )}
            </span>
            <span>
              <span className={`${styles.pill} ${PILL_CLASS[r.status]}`}>
                <span className="dot" />
                {r.status}
              </span>
            </span>
            <span className={styles.more}>›</span>
          </Link>
        );
      })}

      <div className={styles.pager}>
        <span>showing 1–{runs.length} of 128</span>
        <div className={styles.pagerBtns}>
          <button>‹</button>
          <button className={styles.pagerBtnActive}>1</button>
          <button>2</button>
          <button>3</button>
          <button>4</button>
          <button>…</button>
          <button>11</button>
          <button>›</button>
        </div>
      </div>
    </div>
  );
}
