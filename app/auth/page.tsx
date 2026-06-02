import { Nav } from "@/components/Nav";
import { Term } from "@/components/Term";
import { AuthForms } from "@/components/auth/AuthForms";
import styles from "@/components/auth/auth.module.css";

export const metadata = {
  title: "Sign in — Prompt Optimizer",
  description: "Sign in or create an account to keep your runs and winners.",
};

const BULLETS = [
  { n: "01", title: "Run history.", body: "All your past runs, the full event log, every candidate's score breakdown." },
  { n: "02", title: "BYO keys.", body: "Bring your OpenAI / Anthropic / Gemini keys; we never persist them." },
  { n: "03", title: "Email on done.", body: "Long runs finish in the background; we ping you when they do." },
  { n: "04", title: "Team workspaces.", body: "Share a winning prompt with an immutable runId." },
];

export default function AuthPage() {
  return (
    <>
      <Nav right={{}} />
      <div className={styles.auth}>
        <div className={styles.panel}>
          <AuthForms />
        </div>

        <div className={styles.side}>
          <div className={styles.sideInner}>
            <span className="eyebrow" style={{ marginBottom: 24 }}>
              {"// why an account"}
            </span>
            <h2>
              Every run you&apos;ve ever made, <em>kept</em>, <em>ranked</em>,{" "}
              <em>diffable</em>.
            </h2>
            <p>
              Anonymous runs are fine. An account remembers the winners, lets
              you re-run with new criteria, and notifies you when a long batch
              finishes overnight.
            </p>
            <div className={styles.bullets}>
              {BULLETS.map((b) => (
                <div key={b.n} className={styles.bullet}>
                  <span className="n">{b.n}</span>
                  <div>
                    <b>{b.title}</b> {b.body}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.sideTerm}>
            <Term
              title="auth.service"
              status={
                <span className="chip">
                  <span
                    className="chip__dot"
                    style={{ color: "var(--ok)" }}
                  />
                  healthy
                </span>
              }
            >
              <span className="c-cmt">{"// last 24h"}</span>
              {"\n"}
              <span className="c-key">accounts</span>
              {"     "}
              <span className="c-num">12,841</span>
              {"\n"}
              <span className="c-key">active.runs</span>
              {"  "}
              <span className="c-num">47</span>
              {"\n"}
              <span className="c-key">avg.latency</span>
              {" "}
              <span className="c-num">42ms</span>
              {"\n"}
              <span className="c-cmt">{"// data is illustrative"}</span>
              {"\n"}
              <span className="c-prompt">›</span> <span className="cursor" />
            </Term>
          </div>
        </div>
      </div>
    </>
  );
}
