import Link from "next/link";

import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { Term } from "@/components/Term";
import { HeroStream } from "@/components/landing/HeroStream";
import styles from "@/components/landing/landing.module.css";

export const metadata = {
  title: "Prompt Optimizer — пошук кращого промпту по 4 осях",
  description:
    "Generate up to 20 prompt variants, run them across model families, score them on quality / speed / cost / tokens, then rank with TOPSIS, EDAS, and WASPAS.",
};

const POINTS = [
  {
    num: "01 / generate",
    title: "Vary the prompt",
    body: "A generator service rewrites your input N times across the model families you allowed — same intent, different wording, structure, instructions, examples.",
  },
  {
    num: "02 / run",
    title: "Execute against models",
    body: "Each variant runs against the chosen evaluation models. Latency, tokens in/out, cached tokens and cost are captured per call.",
  },
  {
    num: "03 / judge",
    title: "Score the output",
    body: "Quality is judged by an LLM-judge, rule-based assessor, or hard equality — depending on whether you described, ruled, or pinned the expected output.",
  },
  {
    num: "04 / rank",
    title: "Pick the survivors",
    body: "An aggregator combines speed, cost, tokens, and quality into one score using three MCDM algorithms and a disagreement penalty.",
  },
] as const;

const AXES = [
  {
    type: "quality",
    name: "Quality",
    desc: "Embedding similarity to expected output, judge-LLM verdict, or rule pass-rate — whichever evaluation type you picked.",
    weight: 0.45,
  },
  {
    type: "speed",
    name: "Speed",
    desc: "Wall-clock latency of the model call. Lower is better. Streamed tokens are not counted as “finished”.",
    weight: 0.25,
  },
  {
    type: "cost",
    name: "Cost",
    desc: "Per-call USD cost using each provider's published pricing for input, cached input, and output tokens.",
    weight: 0.2,
  },
  {
    type: "token_usage",
    name: "Token usage",
    desc: "Output token count. Useful when context-window pressure matters more than raw cost (long chains, eval batches, summaries).",
    weight: 0.1,
  },
] as const;

const PIPE = [
  {
    svc: "svc · nest",
    name: "optimization-gateway",
    body: "REST + SSE. Accepts the run, emits init events, fans results out to the client.",
  },
  {
    svc: "svc · nest",
    name: "prompt-generator",
    body: "Rewrites your input prompt N times. Strategy depends on evaluation type.",
  },
  {
    svc: "svc · nest",
    name: "prompt-evaluator",
    body: "Runs each candidate, judges output, tallies cost + latency + tokens.",
  },
  {
    svc: "svc · go",
    name: "optimization-aggregator",
    body: "Tracks completion in Redis; computes MCDM scores once everyone reports in.",
  },
  {
    svc: "svc · nest",
    name: "notification",
    body: "Email when the run finishes (or breaks). Welcome mail too.",
  },
] as const;

export default function LandingPage() {
  return (
    <>
      <Nav />
      <main className="grid-bg">
        {/* hero */}
        <section className={styles.hero}>
          <div className={styles.heroInner}>
            <div>
              <div className={styles.heroMeta}>
                <span>v0.4 — alpha</span>
                <span>build 2026.05.28</span>
                <span className="accent">● gateway online</span>
              </div>
              <h1 className={styles.manifesto}>
                You wrote a prompt. It works <s>most of the time</s>. Now it has
                to be <em>fast</em>, <em>cheap</em>, <em>short</em>, and{" "}
                <em>correct</em> — across <strong>five model families</strong> —
                and you have to prove it.
                <br />
                <br />
                <strong>Prompt Optimizer</strong> generates up to{" "}
                <u>20 variants</u> of your prompt, runs them through every model
                you pick, scores each one along four axes, and ranks the
                survivors with <u>TOPSIS</u>, <u>EDAS</u>, and <u>WASPAS</u> —
                three multi-criteria decision algorithms that disagree often
                enough to be interesting.
                <br />
                <br />
                <span className="dim">
                  {"// it is not a chat. it is a search."}
                </span>
              </h1>
              <div className={styles.heroCta}>
                <Link className="btn btn--primary btn--lg" href="/app">
                  <span>start a run</span>
                  <span style={{ opacity: 0.8 }}>→</span>
                </Link>
                <Link className="btn btn--lg" href="/algorithms">
                  read the algorithms
                </Link>
              </div>
            </div>

            <div className={styles.heroTerm}>
              <Term
                title="~/runs/0f3c-92b1 — live"
                status={
                  <span className="chip chip--accent">
                    <span className="chip__dot" />
                    streaming
                  </span>
                }
              >
                <HeroStream />
              </Term>
            </div>
          </div>
        </section>

        {/* what it does */}
        <section className="section">
          <div className="container">
            <div className={styles.sectionHead}>
              <div>
                <span className="eyebrow">what it does</span>
                <h2>Four jobs, one queue. The whole pipeline is event-driven.</h2>
              </div>
              <p>
                Five Nest/Go services talking over RabbitMQ. The UI just listens
                to the SSE stream and renders whatever shows up.
              </p>
            </div>
            <div className={styles.points}>
              {POINTS.map((p) => (
                <div key={p.num} className={styles.point}>
                  <div className={styles.pointNum}>{p.num}</div>
                  <h3 className={styles.pointTitle}>{p.title}</h3>
                  <p className={styles.pointBody}>{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* axes */}
        <section className="section">
          <div className="container">
            <div className={styles.sectionHead}>
              <div>
                <span className="eyebrow">axes</span>
                <h2>Pick what “better” means. The weights have to sum to one.</h2>
              </div>
              <p>
                We don&apos;t believe in a universal best prompt. We believe in{" "}
                <strong>your</strong> best prompt — which is whichever one wins
                under <strong>your</strong> weights.
              </p>
            </div>
            <div className={styles.axes}>
              {AXES.map((a) => (
                <div key={a.type} className={styles.axis}>
                  <div className={styles.axisId}>
                    type: <span className="accent">{a.type}</span>
                  </div>
                  <h3 className={styles.axisName}>{a.name}</h3>
                  <p className={styles.axisDesc}>{a.desc}</p>
                  <div className={styles.bar}>
                    <div
                      className={styles.barFill}
                      style={{ width: `${a.weight * 100}%` }}
                    />
                  </div>
                  <div className={styles.axisFoot}>
                    <span>weight</span>
                    <span className="accent">{a.weight.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* pipeline */}
        <section className="section">
          <div className="container">
            <div className={styles.sectionHead}>
              <div>
                <span className="eyebrow">topology</span>
                <h2>Five services. One queue. No state on the wire.</h2>
              </div>
              <p>
                Everything flows through RabbitMQ. The aggregator decides when a
                run is done; the gateway streams events to your browser over SSE.
              </p>
            </div>
            <div className={styles.pipe}>
              {PIPE.map((n) => (
                <div key={n.name} className={styles.pipeNode}>
                  <div className={styles.pipeSvc}>{n.svc}</div>
                  <div className={styles.pipeName}>{n.name}</div>
                  <div className={styles.pipeBody}>{n.body}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* quote */}
        <section className="section">
          <div className="container">
            <span className="eyebrow">why bother</span>
            <p className={styles.quote}>
              A 200-token prompt running 50k times a month at{" "}
              <strong>gpt-5</strong> rates is a line item. The same prompt,
              rewritten and re-routed to <strong>gemini-2.5-flash</strong>, might
              be free and faster — but only if you can <strong>prove</strong>{" "}
              the output is still good enough.
              <br />
              <br />
              That proof is the whole product.
            </p>
          </div>
        </section>

        {/* cta */}
        <section
          className="section"
          style={{ borderBottom: 0, paddingBottom: 64 }}
        >
          <div className="container">
            <div className={styles.ctaBlock}>
              <div>
                <span className="eyebrow">ready</span>
                <h2>Paste a prompt. Pick your axes. Watch it race itself.</h2>
                <p className="dim" style={{ margin: 0, fontSize: 13 }}>
                  Runs cost cents. The dashboard keeps every winner.
                </p>
              </div>
              <div className="row">
                <Link className="btn btn--lg" href="/algorithms">
                  algorithms →
                </Link>
                <Link className="btn btn--primary btn--lg" href="/app">
                  start a run
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
