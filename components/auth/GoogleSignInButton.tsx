"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { getGoogleClientId, isGoogleClientConfigured } from "@/lib/googleOAuth";

type GsiText = "signin_with" | "signup_with";

interface GoogleSignInButtonProps {
  label: ReactNode;
  text?: GsiText;
  disabled?: boolean;
  className?: string;
  onCredential: (credential: string) => void | Promise<void>;
}

/**
 * Visible app-styled button stacked under an invisible official GIS button — GIS
 * receives the click; we keep our look. Resizing the wrapper re-renders the
 * GIS iframe at the matching width.
 */
export function GoogleSignInButton({
  label,
  text = "signin_with",
  disabled = false,
  className = "",
  onCredential,
}: GoogleSignInButtonProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [btnWidth, setBtnWidth] = useState(320);
  const onCredentialRef = useRef(onCredential);
  onCredentialRef.current = onCredential;

  useLayoutEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const measure = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      setBtnWidth(w > 0 ? w : 320);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (!existing) {
      existing = document.createElement("script");
      existing.src = "https://accounts.google.com/gsi/client";
      existing.async = true;
      existing.defer = true;
      existing.onload = () => setScriptReady(true);
      document.body.appendChild(existing);
    } else if (window.google?.accounts?.id) {
      setScriptReady(true);
    } else {
      existing.addEventListener("load", () => setScriptReady(true), { once: true });
    }
  }, []);

  const render = useCallback(() => {
    const el = mountRef.current;
    const clientId = getGoogleClientId();
    if (!scriptReady || !el || !clientId || !window.google?.accounts?.id) return;

    el.innerHTML = "";
    window.google.accounts.id.initialize({
      client_id: clientId,
      use_fedcm_for_button: false,
      callback: (response: { credential: string }) => {
        void onCredentialRef.current(response.credential);
      },
    });
    window.google.accounts.id.renderButton(el, {
      type: "standard",
      theme: "outline",
      size: "large",
      width: btnWidth,
      text,
    });
  }, [scriptReady, text, btnWidth]);

  useEffect(() => {
    render();
    return () => {
      if (mountRef.current) mountRef.current.innerHTML = "";
    };
  }, [render]);

  if (!isGoogleClientConfigured()) {
    return (
      <p style={{ fontSize: 12, color: "var(--text-faint)", textAlign: "center" }}>
        Google Client ID is not configured (NEXT_PUBLIC_GOOGLE_CLIENT_ID).
      </p>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className={className}
      style={{ position: "relative", width: "100%", minHeight: 40 }}
      aria-label={typeof label === "string" ? label : "Google"}
    >
      <button
        type="button"
        className="btn"
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        style={{
          width: "100%",
          justifyContent: "center",
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.1 3.54-5.18 3.54-8.89z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.27v3.13A11.99 11.99 0 0 0 12 24z" />
          <path fill="#FBBC05" d="M5.27 14.27a7.21 7.21 0 0 1 0-4.54V6.6H1.27a12 12 0 0 0 0 10.8l4-3.13z" />
          <path fill="#EA4335" d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.43-3.43A11.96 11.96 0 0 0 12 0a11.99 11.99 0 0 0-10.73 6.6l4 3.13C6.22 6.88 8.87 4.77 12 4.77z" />
        </svg>
        {label}
      </button>
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          opacity: 0,
          pointerEvents: disabled ? "none" : "auto",
        }}
      >
        <div
          ref={mountRef}
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        />
      </div>
    </div>
  );
}
