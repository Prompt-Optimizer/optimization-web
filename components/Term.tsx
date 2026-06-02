import type { ReactNode } from "react";

interface Props {
  title?: string;
  status?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Term({ title, status, className, children }: Props) {
  return (
    <div className={`term${className ? ` ${className}` : ""}`}>
      <div className="term__head">
        <div className="term__dots" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        {title && <div className="term__title">{title}</div>}
        {status && <div style={{ marginLeft: "auto" }}>{status}</div>}
      </div>
      <div className="term__body">{children}</div>
    </div>
  );
}
