"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { listRuns } from "@/lib/api";
import type { ListRunsResponse, OptimizationStatus, RunSummary } from "@/lib/types";

import styles from "./dashboard.module.css";

const LIMIT = 20;

const PILL_CLASS: Record<OptimizationStatus, string> = {
  pending: styles.pillPending,
  completed: styles.pillCompleted,
  failed: styles.pillFailed,
};

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const s = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-GB");
}

function bestScore(r: RunSummary): number | null {
  if (!r.rankings || r.rankings.length === 0) return null;
  if (r.bestPromptId) {
    const found = r.rankings.find((x) => x.promptId === r.bestPromptId);
    if (found) return found.score;
  }
  return Math.max(...r.rankings.map((x) => x.score));
}

function pageWindow(current: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push("…");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < totalPages - 1) pages.push("…");
  pages.push(totalPages);
  return pages;
}

export function RunsDashboard() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListRunsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listRuns(page, LIMIT)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((e: unknown) => {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "failed to load runs");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  const total = data?.pagination.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const runs = data?.runs ?? [];
  const from = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const to = Math.min(page * LIMIT, total);
  const owner = user?.name || user?.email?.split("@")[0] || "you";

  return (
    <div className={styles.dash}>
      <div className={styles.head}>
        <div>
          <span className="eyebrow">workspace · {owner}</span>
          <h1>Runs</h1>
          <div className="dim">
            Every optimization you&apos;ve ever started — recent first.
          </div>
        </div>
        <div className="row">
          <Link className="btn btn--primary" href="/app">
            + new run
          </Link>
        </div>
      </div>

      <div className={styles.runs}>
        <div className={styles.headRow}>
          <span>run · prompt</span>
          <span className={styles.hideSm}>eval</span>
          <span className={styles.hideSm}>prompts</span>
          <span className={styles.hideSm}>started</span>
          <span className={styles.num}>score</span>
          <span className={styles.num}>cost</span>
          <span>status</span>
          <span />
        </div>

        {loading && (
          <div className={styles.empty}>loading runs…</div>
        )}

        {!loading && error && (
          <div className={styles.empty}>
            <span className="text-err">✗ {error}</span>
          </div>
        )}

        {!loading && !error && runs.length === 0 && (
          <div className={styles.empty}>
            no runs yet —{" "}
            <Link href="/app" style={{ color: "var(--accent)" }}>
              start one
            </Link>
          </div>
        )}

        {!loading &&
          !error &&
          runs.map((r) => {
            const score = bestScore(r);
            const cost = r.metrics?.totalCost ?? 0;
            return (
              <Link
                key={r.runId}
                href={`/app?run=${encodeURIComponent(r.runId)}`}
                className={styles.row}
                style={{ color: "inherit", textDecoration: "none" }}
              >
                <div style={{ overflow: "hidden" }}>
                  <div className={styles.id}>{r.runId.slice(0, 8)}</div>
                  <div
                    className={`${styles.label} faint`}
                    style={{ fontSize: 11.5 }}
                  >
                    {r.inputPrompt || "(no input prompt)"}
                  </div>
                </div>
                <span className={styles.hideSm}>
                  <span className="chip">{r.evaluation?.type ?? "—"}</span>
                </span>
                <span className={styles.hideSm}>
                  {r.totalGeneratedPrompts} / {r.totalEvaluations}
                </span>
                <span className={styles.hideSm}>{timeAgo(r.createdAt)}</span>
                <span className={styles.num}>
                  {score === null ? (
                    <span className="faint">—</span>
                  ) : (
                    score.toFixed(3)
                  )}
                </span>
                <span className={styles.num}>
                  {cost === 0 ? (
                    <span className="faint">—</span>
                  ) : (
                    `$${cost.toFixed(4)}`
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
          <span>
            {total === 0
              ? "no runs"
              : `showing ${from}–${to} of ${total}`}
          </span>
          <div className={styles.pagerBtns}>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              aria-label="previous page"
            >
              ‹
            </button>
            {pageWindow(page, totalPages).map((p, i) =>
              p === "…" ? (
                <button key={`gap-${i}`} type="button" disabled>
                  …
                </button>
              ) : (
                <button
                  key={p}
                  type="button"
                  className={p === page ? styles.pagerBtnActive : undefined}
                  onClick={() => setPage(p)}
                  disabled={loading}
                >
                  {p}
                </button>
              ),
            )}
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              aria-label="next page"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
