import Link from "next/link";

import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { RunsTable } from "@/components/dashboard/RunsTable";
import styles from "@/components/dashboard/dashboard.module.css";

export const metadata = {
  title: "Runs — Prompt Optimizer",
  description: "Every optimization run you've ever started — recent first.",
};

const RUNS = [
  { id: "0f3c-92b1", prompt: "Extract structured invoice data into JSON {vendor, total, due}", evalType: "param_builder", winner: "gemini-2.5-flash", started: "2m ago", score: 0.872, cost: 0.0184, status: "pending" as const, starred: true },
  { id: "0f3a-1d7e", prompt: "Summarize a Slack thread into a 3-bullet exec brief", evalType: "plain_explanation", winner: "claude-haiku-4-5", started: "14m ago", score: 0.911, cost: 0.0142, status: "completed" as const, starred: true },
  { id: "0f37-aa01", prompt: "Translate UI strings to Ukrainian preserving placeholders", evalType: "hard_output", winner: "gpt-4.1-mini", started: "1h ago", score: 0.943, cost: 0.0231, status: "completed" as const, starred: false },
  { id: "0f36-22bd", prompt: "Classify support tickets into 12 categories with confidence", evalType: "hard_output", winner: "claude-sonnet-4-6", started: "3h ago", score: 0.889, cost: 0.0451, status: "completed" as const, starred: false },
  { id: "0f34-9c10", prompt: "Generate diff explanation from git patch (≤120 words)", evalType: "plain_explanation", winner: "—", started: "4h ago", score: 0, cost: 0.0021, status: "failed" as const, starred: false },
  { id: "0f33-55a2", prompt: "Convert SQL to natural-language description for non-tech reader", evalType: "plain_explanation", winner: "gpt-4o-mini", started: "5h ago", score: 0.834, cost: 0.0287, status: "completed" as const, starred: false },
  { id: "0f30-7e12", prompt: "Extract product attributes from messy HTML into a typed object", evalType: "param_builder", winner: "gpt-5-mini", started: "yesterday", score: 0.902, cost: 0.0612, status: "completed" as const, starred: true },
  { id: "0f2f-3b9d", prompt: "Rewrite cold outreach email · friendlier, ≤80 words", evalType: "plain_explanation", winner: "gemini-2.5-flash-lite", started: "yesterday", score: 0.795, cost: 0.0044, status: "completed" as const, starred: false },
  { id: "0f2e-fa44", prompt: "Detect PII fields in a JSON sample and mask in place", evalType: "hard_output", winner: "claude-opus-4-7", started: "2d ago", score: 0.918, cost: 0.1124, status: "completed" as const, starred: false },
  { id: "0f2d-1014", prompt: "Generate 5 alternative subject lines for an A/B test", evalType: "plain_explanation", winner: "gpt-4.1", started: "2d ago", score: 0.812, cost: 0.0091, status: "completed" as const, starred: false },
  { id: "0f2c-cc02", prompt: "Validate a YAML config and surface offending paths", evalType: "param_builder", winner: "—", started: "3d ago", score: 0, cost: 0, status: "pending" as const, starred: false },
  { id: "0f2a-7711", prompt: "Tag changelog entries by type (feat/fix/chore/docs/test)", evalType: "hard_output", winner: "gemini-2.0-flash", started: "3d ago", score: 0.951, cost: 0.0019, status: "completed" as const, starred: false },
];

export default function DashboardPage() {
  return (
    <>
      <Nav right={{ cta: { label: "→ new run", href: "/app" }, ghost: { label: "@you", href: "/auth" } }} />
      <ProtectedRoute>
      <div className={styles.dash}>
        <div className={styles.head}>
          <div>
            <span className="eyebrow">workspace · @you</span>
            <h1>Runs</h1>
            <div className="dim">
              Every optimization you&apos;ve ever started — recent first.
            </div>
          </div>
          <div className="row">
            <div className="seg" role="tablist">
              <button className="is-active">all</button>
              <button>mine</button>
              <button>starred</button>
            </div>
            <Link className="btn btn--primary" href="/app">
              + new run
            </Link>
          </div>
        </div>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <div className={styles.statLbl}>runs · 30d</div>
            <div className={styles.statV}>128</div>
            <div className={`${styles.statD} ${styles.statDOk}`}>+24 vs prev</div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statLbl}>spend · 30d</div>
            <div className={styles.statV}>$14.62</div>
            <div className={styles.statD}>avg $0.114/run</div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statLbl}>best win-rate</div>
            <div className={styles.statV}>gpt-4.1-mini</div>
            <div className={styles.statD}>37 / 128 picks</div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statLbl}>avg score Δ</div>
            <div className={styles.statV}>+0.18</div>
            <div className={styles.statD}>vs your input prompt</div>
          </div>
        </div>

        <div className={styles.filters}>
          <div className={styles.search}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              className="input"
              placeholder="search by runId, prompt, model…"
            />
          </div>
          <select className="select" style={{ width: 160 }} defaultValue="all">
            <option value="all">all evaluations</option>
            <option value="hard_output">hard_output</option>
            <option value="plain_explanation">plain_explanation</option>
            <option value="param_builder">param_builder</option>
          </select>
          <select className="select" style={{ width: 160 }} defaultValue="30d">
            <option value="30d">last 30 days</option>
            <option value="7d">last 7 days</option>
            <option value="24h">last 24h</option>
            <option value="all">all time</option>
          </select>
          <div
            className="row faint"
            style={{ marginLeft: "auto", fontSize: 12 }}
          >
            <span>128 runs · 4 in progress</span>
          </div>
        </div>

        <RunsTable runs={RUNS} />
      </div>
      </ProtectedRoute>
      <Footer
        links={[
          { label: "overview", href: "/" },
          { label: "docs", href: "/algorithms" },
          { label: "optimizer", href: "/app" },
        ]}
      />
    </>
  );
}
