"use client";

import { Group } from "./Group";

interface Props {
  value: string;
  onChange: (next: string) => void;
}

export function PromptInput({ value, onChange }: Props) {
  return (
    <Group index="01" title="input prompt" meta={`${value.length} chars`}>
      <textarea
        className="textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste the prompt you want to optimize. Min 20 chars. Be specific about expected output."
      />
    </Group>
  );
}
