import type { ReactNode } from "react";

import styles from "./optimizer.module.css";

interface Props {
  index?: string;
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
}

export function Group({ index, title, meta, children }: Props) {
  return (
    <div className={styles.group}>
      <div className={styles.groupTitle}>
        <span>
          {index && `${index} · `}
          {title}
        </span>
        {meta && <span className="meta">{meta}</span>}
      </div>
      {children}
    </div>
  );
}
