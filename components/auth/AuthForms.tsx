"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { signIn, signUp } from "@/lib/auth";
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
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const data = new FormData(e.currentTarget);
    try {
      if (mode === "signin") {
        await signIn({
          email: data.get("email") as string,
          password: data.get("password") as string,
        });
      } else {
        await signUp({
          email: data.get("email") as string,
          password: data.get("password") as string,
          firstName: data.get("firstName") as string,
          lastName: data.get("lastName") as string,
        });
      }
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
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
          onClick={() => switchMode("signin")}
        >
          sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={`${styles.tab}${mode === "signup" ? ` ${styles.tabActive}` : ""}`}
          onClick={() => switchMode("signup")}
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
                name="email"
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
                name="password"
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>
            <label className="check">
              <input type="checkbox" /> keep me signed in for 30 days
            </label>
            {error && <p className={styles.error}>{error}</p>}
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
                <input className="input" name="firstName" placeholder="Olena" />
              </div>
              <div className="field">
                <label className="field__label">last name</label>
                <input className="input" name="lastName" placeholder="Koval" />
              </div>
            </div>
            <div className="field">
              <label className="field__label">work email</label>
              <input
                className="input"
                type="email"
                name="email"
                placeholder="you@team.dev"
                required
              />
            </div>
            <div className="field">
              <label className="field__label">password</label>
              <input
                className="input"
                type="password"
                name="password"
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
            {error && <p className={styles.error}>{error}</p>}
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
            <a href="#" onClick={(e) => { e.preventDefault(); switchMode("signup"); }}>
              create an account →
            </a>
          </>
        ) : (
          <>
            already have one?{" "}
            <a href="#" onClick={(e) => { e.preventDefault(); switchMode("signin"); }}>
              sign in →
            </a>
          </>
        )}
      </div>
    </div>
  );
}
