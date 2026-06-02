"use client";

import { useEffect, useRef } from "react";

import styles from "./landing.module.css";

interface Line {
  d: number;
  h: string;
}

const LINES: Line[] = [
  { d: 0,    h: "<span class='c-cmt'>$ po run --variants=12 --models=gpt-5,claude-opus-4-7,gemini-2.5-flash</span>" },
  { d: 220,  h: "<span class='c-cmt'>// init</span> run.id <span class='c-str'>\"0f3c-92b1\"</span>  user <span class='c-str'>\"@you\"</span>" },
  { d: 420,  h: "<span class='c-cmt'>// criteria</span> quality <span class='c-num'>0.45</span>  speed <span class='c-num'>0.25</span>  cost <span class='c-num'>0.20</span>  tokens <span class='c-num'>0.10</span>" },
  { d: 620,  h: "<span class='c-prompt'>›</span> <span class='c-key'>prompt.generated</span>   p_01  gpt-5         <span class='c-num'>340ms</span>  <span class='c-num'>$0.0021</span>" },
  { d: 880,  h: "<span class='c-prompt'>›</span> <span class='c-key'>prompt.generated</span>   p_02  claude-sonnet  <span class='c-num'>410ms</span>  <span class='c-num'>$0.0017</span>" },
  { d: 1100, h: "<span class='c-prompt'>›</span> <span class='c-key'>prompt.generated</span>   p_03  gemini-2.5     <span class='c-num'>180ms</span>  <span class='c-num'>$0.0002</span>" },
  { d: 1380, h: "<span class='c-prompt'>›</span> <span class='c-key'>prompt.evaluated</span>   p_01  quality=<span class='c-num'>0.91</span>  out=<span class='c-num'>142t</span>" },
  { d: 1620, h: "<span class='c-prompt'>›</span> <span class='c-key'>prompt.evaluated</span>   p_03  quality=<span class='c-num'>0.86</span>  out=<span class='c-num'>118t</span>" },
  { d: 1860, h: "<span class='c-prompt'>›</span> <span class='c-key'>prompt.evaluated</span>   p_02  quality=<span class='c-num'>0.94</span>  out=<span class='c-num'>156t</span>" },
  { d: 2120, h: "<span class='c-cmt'>// aggregating · topsis ✓ edas ✓ waspas ✓</span>" },
  { d: 2380, h: "<span class='c-ok'>✓</span> winner <span class='c-key'>p_03</span>  score=<span class='c-num'>0.872</span>  Δcost <span class='c-ok'>-91%</span>  Δlat <span class='c-ok'>-47%</span>" },
  { d: 2580, h: "<span class='c-cmt'>// 12 variants · 36 evals · $0.0184 · 4.8s</span>" },
  { d: 2780, h: "<span class='c-prompt'>›</span> <span class='cursor'></span>" },
];

export function HeroStream() {
  const out = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = out.current;
    if (!target) return;

    const timeouts = new Set<ReturnType<typeof setTimeout>>();
    let stopped = false;

    const schedule = (fn: () => void, ms: number) => {
      const t = setTimeout(() => {
        timeouts.delete(t);
        if (!stopped) fn();
      }, ms);
      timeouts.add(t);
    };

    const play = () => {
      if (stopped) return;
      target.innerHTML = "";
      for (const { d, h } of LINES) {
        schedule(() => {
          if (stopped) return;
          const el = document.createElement("span");
          el.className = styles.streamLine;
          el.innerHTML = `${h}\n`;
          target.appendChild(el);
          target.scrollTop = target.scrollHeight;
        }, d);
      }
      schedule(play, LINES[LINES.length - 1].d + 5000);
    };

    play();
    return () => {
      stopped = true;
      timeouts.forEach((t) => clearTimeout(t));
    };
  }, []);

  return <div ref={out} aria-live="polite" />;
}
