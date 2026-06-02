"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { useAuth } from "@/contexts/AuthContext";

import { GoogleSignInButton } from "./GoogleSignInButton";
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
  const router = useRouter();
  const { login, register, loginWithGoogle } = useAuth();

  const [mode, setMode] = useState<Mode>("signin");
  const [pwd, setPwd] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busy = submitting || googleLoading;

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    try {
      if (mode === "signin") {
        await login(email, password);
      } else {
        const name = String(data.get("name") || "").trim();
        await register(email, password, name);
      }
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    setGoogleLoading(true);
    setError(null);
    try {
      await loginWithGoogle(credential);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setGoogleLoading(false);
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
                disabled={busy}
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
                disabled={busy}
              />
            </div>
            <label className="check">
              <input type="checkbox" disabled={busy} /> keep me signed in for 30 days
            </label>
            {error && <p className={styles.error}>{error}</p>}
            <button
              type="submit"
              className="btn btn--primary"
              disabled={busy}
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
            <div className="field">
              <label className="field__label">name</label>
              <input
                className="input"
                name="name"
                placeholder="Olena Koval"
                autoComplete="name"
                required
                minLength={2}
                disabled={busy}
              />
            </div>
            <div className="field">
              <label className="field__label">work email</label>
              <input
                className="input"
                type="email"
                name="email"
                placeholder="you@team.dev"
                autoComplete="email"
                required
                disabled={busy}
              />
            </div>
            <div className="field">
              <label className="field__label">password</label>
              <input
                className="input"
                type="password"
                name="password"
                placeholder="••••••••"
                autoComplete="new-password"
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                required
                disabled={busy}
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
              <input type="checkbox" required disabled={busy} />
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
              disabled={busy}
              style={{ justifyContent: "center", marginTop: 4 }}
            >
              {submitting ? "creating…" : "create account →"}
            </button>
          </form>
        </>
      )}

      <div className={styles.divider}>or continue with</div>

      <div className={styles.oauth}>
        <GoogleSignInButton
          label={
            googleLoading
              ? "Signing in with Google…"
              : mode === "signin"
                ? "Sign in with Google"
                : "Sign up with Google"
          }
          text={mode === "signin" ? "signin_with" : "signup_with"}
          disabled={busy}
          onCredential={handleGoogleCredential}
        />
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
