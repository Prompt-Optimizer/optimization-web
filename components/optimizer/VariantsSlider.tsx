"use client";

import { Group } from "./Group";

interface Props {
  value: number;
  onChange: (n: number) => void;
}

export function VariantsSlider({ value, onChange }: Props) {
  return (
    <Group index="05" title="variants" meta={`${value} prompts`}>
      <input
        type="range"
        className="slider"
        min={1}
        max={20}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
      <div
        className="faint"
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 11,
          marginTop: 6,
        }}
      >
        <span>1 (fast)</span>
        <span>20 (thorough)</span>
      </div>
    </Group>
  );
}
