"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import styles from "./auth.module.css";

type Mode = "signin" | "signup";

const passwordStrength = (v: string): number => {
  let n = 0;
  if (v.length >= 8) n++;
  if (v.length >= 12) n++;
  if (/[0-9]/.test(v)) n++;
  if (/[^A-Za-z0-9]/.test(v)) n++;
  return n;
};

export function AuthForms() {
  const [mode, setMode] = useState<Mode>("signin");
  const [pwd, setPwd] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    // TODO: wire to auth service POST /auth/login or /auth/signup
    await new Promise((r) => setTimeout(r, 700));
    router.push("/dashboard");
  };

  const strength = passwordStrength(pwd);

  return (
    <div className={styles.form}>
      <div className={styles.tabs} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          className={`${styles.tab}${mode === "signin" ? ` ${styles.tabActive}` : ""}`}
          onClick={() => setMode("signin")}
        >
          sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={`${styles.tab}${mode === "signup" ? ` ${styles.tabActive}` : ""}`}
          onClick={() => setMode("signup")}
        >
          create account
        </button>
      </div>

      {mode === "signin" ? (
        <>
          <h1 className={styles.title}>Welcome back.</h1>
          <p className={styles.sub}>Sign in to continue your runs.</p>

          <form className={styles.stack} onSubmit={submit}>
            <div className="field">
              <label className="field__label">email</label>
              <input
                className="input"
                type="email"
                placeholder="you@team.dev"
                autoComplete="email"
                required
              />
            </div>
            <div className="field">
              <label
                className="field__label"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                password
                <a
                  href="#"
                  className="link"
                  style={{ textTransform: "none", letterSpacing: 0, fontSize: 11 }}
                  onClick={(e) => e.preventDefault()}
                >
                  forgot?
                </a>
              </label>
              <input
                className="input"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>
            <label className="check">
              <input type="checkbox" /> keep me signed in for 30 days
            </label>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={submitting}
              style={{ justifyContent: "center", marginTop: 4 }}
            >
              {submitting ? "authenticating…" : "sign in →"}
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className={styles.title}>Create your account.</h1>
          <p className={styles.sub}>Free tier: 10 runs / month. No card.</p>

          <form className={styles.stack} onSubmit={submit}>
            <div className={styles.row2}>
              <div className="field">
                <label className="field__label">first name</label>
                <input className="input" placeholder="Olena" />
              </div>
              <div className="field">
                <label className="field__label">last name</label>
                <input className="input" placeholder="Koval" />
              </div>
            </div>
            <div className="field">
              <label className="field__label">work email</label>
              <input className="input" type="email" placeholder="you@team.dev" required />
            </div>
            <div className="field">
              <label className="field__label">password</label>
              <input
                className="input"
                type="password"
                placeholder="••••••••"
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                required
              />
              <div className={styles.pwd} aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={i < strength ? styles.pwdOn : ""} />
                ))}
              </div>
              <span className="field__hint">
                min 12 chars · 1 number · 1 symbol
              </span>
            </div>
            <label className="check">
              <input type="checkbox" required />
              <span>
                I agree to the{" "}
                <a href="#" className="link" onClick={(e) => e.preventDefault()}>
                  Terms
                </a>{" "}
                and{" "}
                <a href="#" className="link" onClick={(e) => e.preventDefault()}>
                  Privacy
                </a>
                .
              </span>
            </label>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={submitting}
              style={{ justifyContent: "center", marginTop: 4 }}
            >
              {submitting ? "creating…" : "create account →"}
            </button>
          </form>
        </>
      )}

      <div className={styles.divider}>or continue with</div>

      <div className={styles.oauth}>
        <button className="btn" type="button">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.55v-2.18c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.27-1.68-1.27-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.68 1.25 3.34.95.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.18 1.18.92-.26 1.91-.39 2.9-.39s1.98.13 2.9.39c2.21-1.49 3.18-1.18 3.18-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.41-5.27 5.69.41.36.78 1.07.78 2.15v3.18c0 .3.21.66.8.55C20.21 21.38 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5z" />
          </svg>
          GitHub
        </button>
        <button className="btn" type="button">
          <svg width="14" height="14" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.1 3.54-5.18 3.54-8.89z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.27v3.13A11.99 11.99 0 0 0 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.27a7.21 7.21 0 0 1 0-4.54V6.6H1.27a12 12 0 0 0 0 10.8l4-3.13z" />
            <path fill="#EA4335" d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.43-3.43A11.96 11.96 0 0 0 12 0a11.99 11.99 0 0 0-10.73 6.6l4 3.13C6.22 6.88 8.87 4.77 12 4.77z" />
          </svg>
          Google
        </button>
      </div>

      <div className={styles.foot}>
        {mode === "signin" ? (
          <>
            new here?{" "}
            <a href="#" onClick={(e) => { e.preventDefault(); setMode("signup"); }}>
              create an account →
            </a>
          </>
        ) : (
          <>
            already have one?{" "}
            <a href="#" onClick={(e) => { e.preventDefault(); setMode("signin"); }}>
              sign in →
            </a>
          </>
        )}
      </div>

      <p className={styles.legal}>
        By continuing you agree to bring your own provider keys; we do not
        forward any keys to third parties.{" "}
        <a href="#" className="link" style={{ fontSize: 11 }} onClick={(e) => e.preventDefault()}>
          security
        </a>
        .
      </p>
    </div>
  );
}
