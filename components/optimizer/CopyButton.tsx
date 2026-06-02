"use client";

import { useState } from "react";

import styles from "./optimizer.module.css";

interface Props {
  text: string;
  label?: string;
}

export function CopyButton({ text, label = "copy" }: Props) {
  const [copied, setCopied] = useState(false);

  const onCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-secure contexts / older browsers.
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* give up silently */
      }
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      className={`${styles.copyBtn}${copied ? ` ${styles.copyBtnOk}` : ""}`}
      onClick={onCopy}
      disabled={!text}
      aria-label="copy prompt to clipboard"
    >
      {copied ? "✓ copied" : label}
    </button>
  );
}
