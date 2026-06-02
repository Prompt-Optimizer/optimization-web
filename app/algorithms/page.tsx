import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { DocsSide } from "@/components/algorithms/DocsSide";
import styles from "@/components/algorithms/algorithms.module.css";

export const metadata = {
  title: "Algorithms — Prompt Optimizer",
  description:
    "How the optimizer decides who wins: TOPSIS, EDAS, WASPAS, combined ranking, and quality penalty.",
};

const SIDE_GROUPS = [
  {
    title: "getting started",
    items: [
      { id: "overview", label: "Overview" },
      { id: "pipeline", label: "Pipeline" },
      { id: "data-model", label: "Data model" },
    ],
  },
  {
    title: "generation",
    items: [
      { id: "strategies", label: "Strategies" },
    ],
  },
  {
    title: "evaluation",
    items: [
      { id: "hard-output", label: "hard_output" },
      { id: "plain-explanation", label: "plain_explanation" },
      { id: "param-builder", label: "param_builder" },
      { id: "judge", label: "LLM-judge" },
    ],
  },
  {
    title: "ranking · mcdm",
    items: [
      { id: "normalization", label: "Normalization" },
      { id: "topsis", label: "TOPSIS" },
      { id: "edas", label: "EDAS" },
      { id: "waspas", label: "WASPAS" },
      { id: "combined", label: "Combined score" },
      { id: "penalty", label: "Quality penalty" },
    ],
  },
  {
    title: "cost & pricing",
    items: [
      { id: "costing", label: "Token cost" },
      { id: "models", label: "Supported models" },
    ],
  },
];

const TOC_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "pipeline", label: "Pipeline" },
  { id: "strategies", label: "Strategies" },
  { id: "hard-output", label: "hard_output" },
  { id: "plain-explanation", label: "plain_explanation" },
  { id: "param-builder", label: "param_builder" },
  { id: "topsis", label: "TOPSIS" },
  { id: "edas", label: "EDAS" },
  { id: "waspas", label: "WASPAS" },
  { id: "combined", label: "Combined" },
  { id: "penalty", label: "Quality penalty" },
  { id: "models", label: "Models" },
];

export default function AlgorithmsPage() {
  return (
    <>
      <Nav />
      <div className={styles.docs}>
        <DocsSide groups={SIDE_GROUPS} />

        <main className={styles.main}>
          <div className={styles.meta}>
            <span className="chip">
              <span className="chip__dot" />
              docs · algorithms
            </span>
            <span>last updated 2026-05-28</span>
            <span>placeholder copy — replace before public launch</span>
          </div>

          <h1 id="overview">How the optimizer decides who wins</h1>
          <p className={styles.lead}>
            A prompt is “good” along four axes that disagree by design: quality,
            speed, cost, and token usage. We generate variants, run them, score
            them, then combine three multi-criteria decision algorithms (TOPSIS,
            EDAS, WASPAS) into a single ranking — with a penalty when the three
            disagree.
          </p>

          <h2 id="pipeline">The pipeline</h2>
          <p>
            A run starts at the gateway, fans out through RabbitMQ, and converges
            on the aggregator. Every transition emits an event the SSE channel
            re-broadcasts to the browser.
          </p>

          {[
            {
              n: "01",
              title: (
                <>
                  <code>POST /optimization/start</code>
                </>
              ),
              body: (
                <>
                  The gateway validates the request, persists an{" "}
                  <code>OptimizationEntity</code> with{" "}
                  <code>status=pending</code>, and publishes{" "}
                  <code>optimization.init</code> to the generator&apos;s queue.
                  Returns a <code>runId</code> the client uses for status and
                  SSE.
                </>
              ),
            },
            {
              n: "02",
              title: (
                <>
                  generator → <code>prompt.generated</code>
                </>
              ),
              body: (
                <>
                  For each requested variant the generator picks a model
                  (round-robin across providers), applies the strategy that
                  matches the evaluation type, and emits a generated event with
                  token and cost metrics.
                </>
              ),
            },
            {
              n: "03",
              title: (
                <>
                  evaluator → <code>prompt.evaluated</code>
                </>
              ),
              body: (
                <>
                  Each candidate is executed against the chosen evaluation
                  models, its output judged, and a <code>quality ∈ [0, 1]</code>{" "}
                  attached alongside run and scoring metrics.
                </>
              ),
            },
            {
              n: "04",
              title: (
                <>
                  aggregator → <code>aggregation.started</code> →{" "}
                  <code>optimization.completed</code>
                </>
              ),
              body: (
                <>
                  The Go aggregator counts events in Redis. When all expected
                  evaluations are in, it computes MCDM scores, picks{" "}
                  <code>bestPromptId</code>, and flips{" "}
                  <code>status=completed</code>.
                </>
              ),
            },
          ].map((s) => (
            <div key={s.n} className={styles.stepper}>
              <div className={styles.stepperNum}>{s.n}</div>
              <div>
                <h3 style={{ marginTop: 0 }}>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </div>
          ))}

          <div className={styles.callout}>
            <strong>SSE.</strong> The browser holds an{" "}
            <code>EventSource(&apos;/optimization/:runId/events&apos;)</code>{" "}
            open from
            submit to completion — no polling.
          </div>

          <h2 id="data-model">Data model</h2>
          <table className={styles.spec}>
            <thead>
              <tr>
                <th>field</th>
                <th>type</th>
                <th>note</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>runId</td>
                <td>uuid</td>
                <td>opaque handle, returned at /start</td>
              </tr>
              <tr>
                <td>inputPrompt</td>
                <td>string · min 20</td>
                <td>the seed prompt to optimize</td>
              </tr>
              <tr>
                <td>totalPrompts</td>
                <td>int · 1..20</td>
                <td>how many variants to generate</td>
              </tr>
              <tr>
                <td>testsPerPrompt</td>
                <td>int · 1..10</td>
                <td>
                  repeat per variant, mutually exclusive with{" "}
                  <code>evaluationModels</code>
                </td>
              </tr>
              <tr>
                <td>evaluationModels</td>
                <td>string[]</td>
                <td>
                  explicit list, mutually exclusive with{" "}
                  <code>testsPerPrompt</code>
                </td>
              </tr>
              <tr>
                <td>optimizationCriteria</td>
                <td>{`{type, weight}[]`}</td>
                <td>weights must sum to 1.0</td>
              </tr>
              <tr>
                <td>evaluation</td>
                <td>EvaluationConfig</td>
                <td>
                  one of hard_output / plain_explanation / param_builder
                </td>
              </tr>
            </tbody>
          </table>

          <h2 id="strategies">Generation strategies</h2>
          <p>
            Each evaluation type maps to its own generation strategy because
            what “vary the prompt” means depends on what we&apos;ll later judge it
            against.
          </p>
          <div className={styles.grid2}>
            {[
              {
                h: "hard_output.strategy",
                p: "Variants must preserve exact output shape. Generator is steered toward formatting and instruction clarity, not creative rewording.",
              },
              {
                h: "plain_explanation.strategy",
                p: "Variants explore tone, structure, role framing. Wider lexical diversity. Used when judging is subjective.",
              },
              {
                h: "param_builder.strategy",
                p: "Variants must emit a JSON object matching the rules schema. The generator is given the schema as part of its system prompt.",
              },
              {
                h: "base-system-prompt",
                p: "All strategies extend a shared system prompt that constrains the rewriter from inventing new requirements or changing intent.",
              },
            ].map((c) => (
              <div key={c.h} className={styles.card}>
                <h4>{c.h}</h4>
                <p>{c.p}</p>
              </div>
            ))}
          </div>

          <h2 id="hard-output">
            Evaluation · <code>hard_output</code>
          </h2>
          <p>
            You provide an <strong>expectedOutput</strong> string. The
            candidate&apos;s output is compared against it with a tolerant
            string similarity, and quality is the resulting score. Use this
            when there&apos;s a single correct answer (extraction, classification,
            transformation).
          </p>
          <div className={styles.formula}>
            quality <span className="op">=</span>{" "}
            <span className="var">similarity</span>(actual, expected){" "}
            <span className="lbl">∈ [0, 1]</span>
          </div>

          <h2 id="plain-explanation">
            Evaluation · <code>plain_explanation</code>
          </h2>
          <p>
            You write a natural-language description of what “good” looks like.
            The judge LLM grades each candidate on a Likert scale, normalized to{" "}
            <code>[0, 1]</code>. Used when output is open-ended (summaries,
            rewrites, creative work).
          </p>

          <h2 id="param-builder">
            Evaluation · <code>param_builder</code>
          </h2>
          <p>
            You provide a JSON-shaped rules object describing required fields,
            allowed values, and bounds. The rule-assessor parses the candidate&apos;s
            output and quality is the fraction of rules passed, optionally
            weighted.
          </p>
          <div className={styles.formula}>
            quality <span className="op">=</span> <span className="op">Σᵢ</span>{" "}
            <span className="var">wᵢ</span> · <span className="op">[</span>
            ruleᵢ passed<span className="op">]</span> <span className="op">/</span>{" "}
            <span className="op">Σᵢ</span> <span className="var">wᵢ</span>
          </div>

          <h2 id="judge">LLM-judge</h2>
          <p>
            The judge is a separate LLM call with a frozen, version-pinned
            returns a score and a short rationale. We don&apos;t trust the
            rationale;
            we surface it so you can.
          </p>

          <h2 id="normalization">Normalization</h2>
          <p>
            Before scoring, each axis is normalized to <code>[0, 1]</code> with
            direction preserved — quality is “more is better”; speed, cost and
            token usage are “less is better” and get inverted.
          </p>
          <div className={styles.formula}>
            <span className="var">x̂ᵢⱼ</span> <span className="op">=</span>{" "}
            <span className="op">(</span>
            <span className="var">xᵢⱼ</span> <span className="op">−</span> min
            <span className="op">)</span> <span className="op">/</span>{" "}
            <span className="op">(</span>max <span className="op">−</span> min
            <span className="op">)</span>{" "}
            <span className="lbl">
              {"// then x̂ ← 1 − x̂ for cost-type axes"}
            </span>
          </div>

          <h2 id="topsis">TOPSIS</h2>
          <p>
            <strong>
              Technique for Order Preference by Similarity to Ideal Solution.
            </strong>{" "}
            For each candidate, compute the Euclidean distance to the ideal
            best (max on every axis) and the ideal worst (min on every axis).
            The score is closeness to the best — far from worst, near to best.
          </p>

          <div className={styles.topsisViz}>
            <svg viewBox="0 0 180 140" width="180" height="140">
              <defs>
                <pattern
                  id="g"
                  width="20"
                  height="20"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 20 0 L 0 0 0 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.5"
                    opacity="0.2"
                  />
                </pattern>
              </defs>
              <rect width="180" height="140" fill="url(#g)" />
              <line
                x1="20"
                y1="120"
                x2="170"
                y2="120"
                stroke="currentColor"
                strokeWidth="1"
                opacity="0.5"
              />
              <line
                x1="20"
                y1="120"
                x2="20"
                y2="10"
                stroke="currentColor"
                strokeWidth="1"
                opacity="0.5"
              />
              <circle cx="160" cy="20" r="4" fill="#10b981" />
              <circle cx="20" cy="120" r="4" fill="#ef4444" />
              <circle cx="105" cy="55" r="5" fill="#3b82f6" />
              <line
                x1="105"
                y1="55"
                x2="160"
                y2="20"
                stroke="#10b981"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1="105"
                y1="55"
                x2="20"
                y2="120"
                stroke="#ef4444"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text x="108" y="50" fontSize="9" fill="currentColor">
                pᵢ
              </text>
              <text x="160" y="14" fontSize="9" fill="#10b981" textAnchor="end">
                A⁺
              </text>
              <text x="22" y="135" fontSize="9" fill="#ef4444">
                A⁻
              </text>
            </svg>
            <div className={styles.topsisLabels}>
              <strong style={{ color: "var(--text)" }}>A⁺</strong>{" "}
              <span className="b">ideal best</span> — max on every weighted axis
              <br />
              <strong style={{ color: "var(--text)" }}>A⁻</strong>{" "}
              <span className="w">ideal worst</span> — min on every weighted
              axis
              <br />
              <strong style={{ color: "var(--text)" }}>pᵢ</strong>{" "}
              <span className="d">candidate</span> — weighted normalized point
            </div>
          </div>

          <div className={styles.formula}>
            <span className="var">d⁺ᵢ</span> <span className="op">=</span> √
            <span className="op">Σⱼ</span> <span className="op">(</span>
            <span className="var">vᵢⱼ</span> <span className="op">−</span>{" "}
            <span className="var">v⁺ⱼ</span>
            <span className="op">)</span>
            <span className="op">²</span>
            <br />
            <span className="var">d⁻ᵢ</span> <span className="op">=</span> √
            <span className="op">Σⱼ</span> <span className="op">(</span>
            <span className="var">vᵢⱼ</span> <span className="op">−</span>{" "}
            <span className="var">v⁻ⱼ</span>
            <span className="op">)</span>
            <span className="op">²</span>
            <br />
            <span className="var">topsisᵢ</span> <span className="op">=</span>{" "}
            <span className="var">d⁻ᵢ</span> <span className="op">/</span>{" "}
            <span className="op">(</span>
            <span className="var">d⁺ᵢ</span> <span className="op">+</span>{" "}
            <span className="var">d⁻ᵢ</span>
            <span className="op">)</span>
          </div>

          <h2 id="edas">EDAS</h2>
          <p>
            <strong>Evaluation based on Distance from Average Solution.</strong>{" "}
            Instead of an ideal point, EDAS measures positive and negative
            distances from the per-axis <em>average</em>. Less sensitive to
            extreme outliers than TOPSIS — useful when a single fast-but-wrong
            variant would otherwise distort the ideal frontier.
          </p>
          <div className={styles.formula}>
            <span className="var">PDAᵢⱼ</span> <span className="op">=</span> max
            <span className="op">(</span>0, <span className="var">xᵢⱼ</span>{" "}
            <span className="op">−</span> <span className="var">x̄ⱼ</span>
            <span className="op">)</span> <span className="op">/</span>{" "}
            <span className="var">x̄ⱼ</span>
            <br />
            <span className="var">NDAᵢⱼ</span> <span className="op">=</span> max
            <span className="op">(</span>0, <span className="var">x̄ⱼ</span>{" "}
            <span className="op">−</span> <span className="var">xᵢⱼ</span>
            <span className="op">)</span> <span className="op">/</span>{" "}
            <span className="var">x̄ⱼ</span>
            <br />
            <span className="var">edasᵢ</span> <span className="op">=</span> ½{" "}
            <span className="op">(</span> <span className="var">SP̂ᵢ</span>{" "}
            <span className="op">+</span> <span className="op">(</span>1{" "}
            <span className="op">−</span> <span className="var">SN̂ᵢ</span>
            <span className="op">)</span> <span className="op">)</span>
          </div>

          <h2 id="waspas">WASPAS</h2>
          <p>
            <strong>Weighted Aggregated Sum-Product Assessment.</strong> Convex
            combination of a weighted sum (compensatory) and a weighted product
            (non-compensatory). The product term punishes candidates that are
            terrible on any single axis — the sum term lets them recover with
            strength elsewhere.
          </p>
          <div className={styles.formula}>
            <span className="var">WSMᵢ</span> <span className="op">=</span>{" "}
            <span className="op">Σⱼ</span> <span className="var">wⱼ</span> ·{" "}
            <span className="var">x̂ᵢⱼ</span>
            <br />
            <span className="var">WPMᵢ</span> <span className="op">=</span>{" "}
            <span className="op">Πⱼ</span> <span className="var">x̂ᵢⱼ</span>
            <span className="op">^</span>
            <span className="var">wⱼ</span>
            <br />
            <span className="var">waspasᵢ</span> <span className="op">=</span>{" "}
            <span className="var">λ</span> · <span className="var">WSMᵢ</span>{" "}
            <span className="op">+</span> <span className="op">(</span>1{" "}
            <span className="op">−</span> <span className="var">λ</span>
            <span className="op">)</span> · <span className="var">WPMᵢ</span>{" "}
            <span className="lbl">{"// λ = 0.5"}</span>
          </div>

          <h2 id="combined">Combined score</h2>
          <p>
            The three algorithms each produce a score in <code>[0, 1]</code>.
            We average them into a combined score, then multiply by the quality
            penalty (below). The result is{" "}
            <code>mcdmScores.final</code>, surfaced everywhere in the UI.
          </p>
          <div className={styles.formula}>
            <span className="var">combinedᵢ</span> <span className="op">=</span>{" "}
            <span className="op">(</span>
            <span className="var">topsisᵢ</span> <span className="op">+</span>{" "}
            <span className="var">edasᵢ</span> <span className="op">+</span>{" "}
            <span className="var">waspasᵢ</span>
            <span className="op">)</span> <span className="op">/</span> 3
            <br />
            <span className="var">finalᵢ</span> <span className="op">=</span>{" "}
            <span className="var">combinedᵢ</span> <span className="op">×</span>{" "}
            <span className="var">penaltyᵢ</span>
          </div>

          <h2 id="penalty">Quality penalty</h2>
          <p>
            A candidate whose raw quality falls below the threshold{" "}
            <code>θ</code> is penalised proportionally — its combined score is
            scaled down rather than zeroed out. Above the threshold the
            multiplier is 1 and the score is unaffected.
          </p>
          <div className={styles.formula}>
            <span className="var">penaltyᵢ</span>{" "}
            <span className="op">=</span>{" "}
            <span className="op">{"{"}</span>
            <br />
            {"  "}1.0
            <span className="lbl">
              {"  // qualityᵢ ≥ θ"}
            </span>
            <br />
            {"  "}
            <span className="var">α</span>{" "}
            <span className="op">×</span>{" "}
            <span className="op">(</span>
            <span className="var">qualityᵢ</span>{" "}
            <span className="op">/</span>{" "}
            <span className="var">θ</span>
            <span className="op">)</span>
            <span className="lbl">
              {"  // qualityᵢ < θ"}
            </span>
            <br />
            <span className="op">{"}"}</span>
            {"  "}
            <span className="lbl">
              {"// θ = 0.6  α = 0.8  (env: MCDM_QUALITY_THRESHOLD, MCDM_PENALTY_SEVERITY)"}
            </span>
          </div>

          <div className={styles.callout}>
            <strong>Why three algorithms?</strong> Any single MCDM method has a
            known failure mode. TOPSIS is sensitive to outliers; EDAS struggles
            with sparse matrices; WASPAS over-rewards balanced mediocrity.
            Averaging them turns each method&apos;s bias into the others&apos;
            check. The quality penalty then filters out candidates that are fast
            and cheap but simply not good enough.
          </div>

          <h2 id="costing">Token cost</h2>
          <p>
            Cost per call is{" "}
            <code>
              (input · in_rate) + (cached_input · cache_rate) + (output ·
              out_rate)
            </code>
            . Per-model rates live in{" "}
            <code>prompt-evaluator/model-costs.txt</code> and{" "}
            <code>prompt-generator/model-costs.txt</code> — keep them in sync
            when providers change pricing.
          </p>

          <h2 id="models">Supported models</h2>
          <p>
            Generation and evaluation can run on any of the models below; you
            mix and match per run. Free-tier Gemini is the only provider that
            doesn&apos;t require a BYO key.
          </p>
          <table className={styles.spec}>
            <thead>
              <tr>
                <th>id</th>
                <th>provider</th>
                <th>name</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["gpt-5.5",          "openai",    "GPT-5.5"],
                ["gpt-5.4-mini",     "openai",    "GPT-5.4 Mini"],
                ["gpt-5.4-nano",     "openai",    "GPT-5.4 Nano"],
                ["gpt-5",            "openai",    "GPT-5"],
                ["gpt-5-mini",       "openai",    "GPT-5 Mini"],
                ["gpt-4.1",          "openai",    "GPT-4.1"],
                ["gpt-4.1-mini",     "openai",    "GPT-4.1 Mini"],
                ["gpt-4.1-nano",     "openai",    "GPT-4.1 Nano"],
                ["gpt-4o",           "openai",    "GPT-4o"],
                ["gpt-4o-mini",      "openai",    "GPT-4o Mini"],
                ["claude-opus-4-7",  "anthropic", "Claude Opus 4.7"],
                ["claude-sonnet-4-6","anthropic", "Claude Sonnet 4.6"],
                ["claude-sonnet-4-5","anthropic", "Claude Sonnet 4.5"],
                ["claude-haiku-4-5", "anthropic", "Claude Haiku 4.5"],
                ["gemini-2.5-pro",   "gemini",    "Gemini 2.5 Pro"],
                ["gemini-2.5-flash", "gemini",    "Gemini 2.5 Flash"],
                ["gemini-2.5-flash-lite","gemini","Gemini 2.5 Flash-Lite"],
                ["gemini-3.1-flash-lite", "gemini", "Gemini 3.1 Flash-Lite"],
              ].map(([id, prov, name]) => (
                <tr key={id}>
                  <td>{id}</td>
                  <td>{prov}</td>
                  <td>{name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </main>

        <aside className={styles.toc}>
          <div className={styles.tocTitle}>on this page</div>
          {TOC_ITEMS.map((t) => (
            <a key={t.id} href={`#${t.id}`}>
              {t.label}
            </a>
          ))}
        </aside>
      </div>
      <Footer
        links={[
          { label: "overview", href: "/" },
          { label: "optimizer", href: "/app" },
          { label: "runs", href: "/dashboard" },
        ]}
      />
    </>
  );
}
