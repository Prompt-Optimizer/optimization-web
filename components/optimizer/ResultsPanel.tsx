"use client";

import { useMemo, useState } from "react";

import type { Candidate } from "@/lib/types";

import { CopyButton } from "./CopyButton";
import styles from "./optimizer.module.css";

interface Props {
  candidates: Record<string, Candidate>;
}

const fmtScore = (n?: number): string => (n != null ? n.toFixed(3) : "—");
const fmtCost = (n?: number): string => (n ? `$${n.toFixed(4)}` : "—");
const fmtLatency = (n?: number): string => (n ? `${Math.round(n)}ms` : "—");

export function ResultsPanel({ candidates }: Props) {
  const sorted = useMemo(
    () =>
      Object.values(candidates).sort(
        (a, b) => (b.score ?? -1) - (a.score ?? -1),
      ),
    [candidates],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (sorted.length === 0) {
    return (
      <div className={styles.emptyState}>
        Optimization finished, but no candidates were returned.
      </div>
    );
  }

  const best = sorted.find((c) => c.winner) ?? sorted[0];
  const selected = sorted.find((c) => c.promptId === selectedId) ?? best;
  const isBest = selected.promptId === best.promptId;
  const selectedRank = sorted.indexOf(selected) + 1;

  const maxScore = Math.max(...sorted.map((c) => c.score ?? 0), 0.0001);
  const totalCost = sorted.reduce((s, c) => s + (c.cost ?? 0), 0);
  const totalTokens = sorted.reduce((s, c) => s + (c.tokens ?? 0), 0);
  const avgScore =
    sorted.reduce((s, c) => s + (c.score ?? 0), 0) / sorted.length;

  // Each result is one (prompt × model) pair — group by the model the test ran
  // on to show which models were used and how many tests each one got.
  const modelCounts = (() => {
    const m = new Map<string, number>();
    for (const c of sorted) {
      const k = c.model ?? "unknown";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  })();

  return (
    <div className={styles.results}>
      <div className={styles.resultsHead}>
        <span>results</span>
        <span>
          {sorted.length} results · {modelCounts.length} models · best{" "}
          {fmtScore(best.score)}
        </span>
      </div>

      <div className={styles.resultStats}>
        <Stat label="results" value={String(sorted.length)} />
        <Stat label="models" value={String(modelCounts.length)} />
        <Stat label="best score" value={fmtScore(best.score)} />
        <Stat label="avg score" value={fmtScore(avgScore)} />
        <Stat label="total cost" value={fmtCost(totalCost)} />
        <Stat
          label="total tokens"
          value={totalTokens ? String(totalTokens) : "—"}
        />
      </div>

      {/* ─── models tested ─── */}
      <div className={styles.modelsRow}>
        <span className={styles.modelsLabel}>models tested</span>
        <div className={styles.modelChips}>
          {modelCounts.map(([model, count]) => (
            <span
              key={model}
              className={`${styles.modelChip}${
                selected.model === model ? ` ${styles.modelChipActive}` : ""
              }`}
              title={`${count} ${count === 1 ? "test" : "tests"} on ${model}`}
            >
              <span className={styles.modelChipName}>{model}</span>
              <span className={styles.modelChipCount}>×{count}</span>
            </span>
          ))}
        </div>
      </div>

      {/* ─── selected prompt detail ─── */}
      <div className={`${styles.detail}${isBest ? ` ${styles.detailBest}` : ""}`}>
        <div className={styles.detailHead}>
          <span className={styles.detailTag}>
            {isBest ? "★ best prompt" : `#${selectedRank} prompt`}
          </span>
          <span className={styles.detailModel}>{selected.model ?? "—"}</span>
          <span className={styles.detailScore}>{fmtScore(selected.score)}</span>
          <span className={styles.detailCopy}>
            <CopyButton text={selected.prompt ?? ""} label="copy prompt" />
          </span>
        </div>

        <div className={styles.detailMetrics}>
          <Stat label="quality" value={fmtScore(selected.quality)} />
          <Stat label="cost" value={fmtCost(selected.cost)} />
          <Stat label="latency" value={fmtLatency(selected.latency)} />
          <Stat
            label="tokens"
            value={selected.tokens ? String(selected.tokens) : "—"}
          />
        </div>

        <div className={styles.detailSection}>
          <div className={styles.detailSecLabel}>
            <span>prompt</span>
            <CopyButton text={selected.prompt ?? ""} />
          </div>
          <pre className={styles.detailBox}>{selected.prompt ?? "—"}</pre>
        </div>

        <div className={styles.detailSection}>
          <div className={styles.detailSecLabel}>
            <span>model output</span>
            {selected.actualOutput ? (
              <CopyButton text={selected.actualOutput} />
            ) : null}
          </div>
          <pre className={styles.detailBox}>
            {selected.actualOutput ?? (
              <span className={styles.detailMuted}>— no output captured —</span>
            )}
          </pre>
        </div>
      </div>

      <div className={styles.selectHint}>
        click any prompt below to inspect it
      </div>

      {/* ─── score bar chart ─── */}
      <div className={styles.chart}>
        <div className={styles.chartTitle}>score by candidate</div>
        {sorted.map((c) => {
          const active = c.promptId === selected.promptId;
          return (
            <div
              key={c.promptId}
              className={`${styles.barRow}${active ? ` ${styles.barRowActive}` : ""}`}
              onClick={() => setSelectedId(c.promptId)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedId(c.promptId);
                }
              }}
            >
              <span className={styles.barLabel} title={c.promptId}>
                {c.model ?? c.promptId.slice(0, 8)}
              </span>
              <div className={styles.barTrack}>
                <div
                  className={`${styles.barFill}${c.promptId === best.promptId ? ` ${styles.barFillBest}` : ""}`}
                  style={{
                    width: `${Math.round(((c.score ?? 0) / maxScore) * 100)}%`,
                  }}
                />
              </div>
              <span className={styles.barVal}>{fmtScore(c.score)}</span>
            </div>
          );
        })}
      </div>

      {/* ─── criteria radar ─── */}
      <Radar
        sorted={sorted}
        best={best}
        selected={selected}
        onSelect={setSelectedId}
      />

      {/* ─── comparison table ─── */}
      <div className={styles.compare}>
        <div className={styles.chartTitle}>comparison</div>
        <div className={styles.cmpHead}>
          <span>#</span>
          <span>model</span>
          <span>prompt</span>
          <span className={styles.cmpNum}>score</span>
          <span className={styles.cmpNum}>quality</span>
          <span className={styles.cmpNum}>cost</span>
          <span className={styles.cmpNum}>latency</span>
          <span className={styles.cmpNum}>tokens</span>
          <span />
        </div>
        {sorted.map((c, i) => {
          const active = c.promptId === selected.promptId;
          const rowBest = c.promptId === best.promptId;
          return (
            <div
              key={c.promptId}
              className={`${styles.cmpRow}${rowBest ? ` ${styles.cmpRowBest}` : ""}${active ? ` ${styles.cmpRowActive}` : ""}`}
              onClick={() => setSelectedId(c.promptId)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedId(c.promptId);
                }
              }}
            >
              <span className={styles.cmpRank}>{rowBest ? "★" : i + 1}</span>
              <span className={styles.cmpModel}>{c.model ?? "—"}</span>
              <span className={styles.cmpPrompt} title={c.prompt ?? ""}>
                {c.prompt ?? "—"}
              </span>
              <span className={styles.cmpNum}>{fmtScore(c.score)}</span>
              <span className={styles.cmpNum}>{fmtScore(c.quality)}</span>
              <span className={styles.cmpNum}>{fmtCost(c.cost)}</span>
              <span className={styles.cmpNum}>{fmtLatency(c.latency)}</span>
              <span className={styles.cmpNum}>{c.tokens ?? "—"}</span>
              <span>
                <CopyButton text={c.prompt ?? ""} />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.resultStat}>
      <div className={styles.resultStatV}>{value}</div>
      <div className={styles.resultStatL}>{label}</div>
    </div>
  );
}

// Radar plots each candidate across the four evaluation criteria. Every axis is
// normalised to 0..1 where 1 = best across the candidate set: quality is taken
// relative to the highest quality, while speed/cost/tokens are "lower is better"
// so they use min/value. All candidates are drawn faintly; the selected one is
// bold and the best is accented, mirroring the rest of the panel's selection.
function Radar({
  sorted,
  best,
  selected,
  onSelect,
}: {
  sorted: Candidate[];
  best: Candidate;
  selected: Candidate;
  onSelect: (id: string) => void;
}) {
  const S = 300;
  const cx = S / 2;
  const cy = S / 2 + 4;
  const R = 96;

  const maxQuality = Math.max(...sorted.map((c) => c.quality ?? 0), 1e-9);
  const positiveMin = (vals: number[]) => {
    const f = vals.filter((v) => v > 0);
    return f.length ? Math.min(...f) : 0;
  };
  const minLat = positiveMin(sorted.map((c) => c.latency ?? 0));
  const minCost = positiveMin(sorted.map((c) => c.cost ?? 0));
  const minTok = positiveMin(sorted.map((c) => c.tokens ?? 0));
  const lower = (v?: number, min?: number) =>
    v && min ? Math.min(1, min / v) : 0;

  const AXES: {
    label: string;
    val: (c: Candidate) => number;
    raw: (c: Candidate) => string;
  }[] = [
    {
      label: "quality",
      val: (c) => (c.quality ?? 0) / maxQuality,
      raw: (c) => fmtScore(c.quality),
    },
    {
      label: "speed",
      val: (c) => lower(c.latency, minLat),
      raw: (c) => fmtLatency(c.latency),
    },
    {
      label: "cost",
      val: (c) => lower(c.cost, minCost),
      raw: (c) => fmtCost(c.cost),
    },
    {
      label: "tokens",
      val: (c) => lower(c.tokens, minTok),
      raw: (c) => (c.tokens ? String(c.tokens) : "—"),
    },
  ];

  const N = AXES.length;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
  const pt = (i: number, r: number): [number, number] => [
    cx + r * Math.cos(angle(i)),
    cy + r * Math.sin(angle(i)),
  ];
  const poly = (c: Candidate) =>
    AXES.map((a, i) => pt(i, R * a.val(c)).join(",")).join(" ");

  const rings = [0.25, 0.5, 0.75, 1];

  // Draw order: faint others, then best, then selected on top.
  const others = sorted.filter(
    (c) => c.promptId !== best.promptId && c.promptId !== selected.promptId,
  );

  return (
    <div className={styles.chart}>
      <div className={styles.chartTitle}>criteria radar</div>
      <svg
        viewBox={`0 0 ${S} ${S}`}
        className={styles.radar}
        role="img"
        aria-label="criteria radar chart"
      >
        {rings.map((lvl) => (
          <polygon
            key={lvl}
            className={styles.radarGrid}
            points={AXES.map((_, i) => pt(i, R * lvl).join(",")).join(" ")}
          />
        ))}
        {AXES.map((a, i) => {
          const [ex, ey] = pt(i, R);
          const [lx, ly] = pt(i, R + 18);
          const cos = Math.cos(angle(i));
          const anchor =
            Math.abs(cos) < 0.3 ? "middle" : cos > 0 ? "start" : "end";
          return (
            <g key={a.label}>
              <line
                className={styles.radarSpoke}
                x1={cx}
                y1={cy}
                x2={ex}
                y2={ey}
              />
              <text
                className={styles.radarAxisLbl}
                x={lx}
                y={ly}
                textAnchor={anchor}
                dominantBaseline="middle"
              >
                {a.label}
              </text>
              <text
                className={styles.radarAxisVal}
                x={lx}
                y={ly + 11}
                textAnchor={anchor}
                dominantBaseline="middle"
              >
                {a.raw(selected)}
              </text>
            </g>
          );
        })}

        {others.map((c) => (
          <polygon
            key={c.promptId}
            className={styles.radarPolyOther}
            points={poly(c)}
            style={{ cursor: "pointer" }}
            onClick={() => onSelect(c.promptId)}
          >
            <title>{c.model ?? c.promptId}</title>
          </polygon>
        ))}

        {best.promptId !== selected.promptId && (
          <polygon
            className={styles.radarPolyBest}
            points={poly(best)}
            style={{ cursor: "pointer" }}
            onClick={() => onSelect(best.promptId)}
          >
            <title>★ best · {best.model ?? best.promptId}</title>
          </polygon>
        )}

        <polygon
          className={
            selected.promptId === best.promptId
              ? styles.radarPolySelBest
              : styles.radarPolySel
          }
          points={poly(selected)}
        />
        {AXES.map((a, i) => {
          const [px, py] = pt(i, R * a.val(selected));
          return (
            <circle
              key={a.label}
              cx={px}
              cy={py}
              r={3}
              className={
                selected.promptId === best.promptId
                  ? styles.radarDotBest
                  : styles.radarDot
              }
            />
          );
        })}
      </svg>
      <div className={styles.radarLegend}>
        <span>
          <i className={`${styles.radarSwatch} ${styles.radarSwatchSel}`} />
          selected
        </span>
        <span>
          <i className={`${styles.radarSwatch} ${styles.radarSwatchBest}`} />
          best
        </span>
      </div>
    </div>
  );
}
