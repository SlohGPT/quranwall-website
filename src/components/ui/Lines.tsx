import type { CSSProperties, ReactNode } from 'react';

/** One line (or block) of a heading that rises out of its own mask; `n` is its place in the order. */
export default function Line({ n = 0, children, className = '' }: { n?: number; children: ReactNode; className?: string }) {
  return (
    <span className="m-line">
      <span className={className} style={{ '--line': n } as CSSProperties}>
        {children}
      </span>
    </span>
  );
}
