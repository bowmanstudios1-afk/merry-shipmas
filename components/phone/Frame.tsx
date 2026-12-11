// F9b: the hairline grid frame (corner ticks, top bar, mono index rail) every page sits in.
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./frame.module.css";
import { fontVars } from "./theme";

type Props = {
  children: ReactNode;
  /** Mono index on the left rail, "01 / 03" style. */
  index?: string;
  /** Right side of the top bar. */
  right?: ReactNode;
};

export default function Frame({ children, index, right }: Props) {
  return (
    <div className={`${fontVars} ${styles.theme} ${styles.frame}`}>
      <div className={styles.border} aria-hidden="true">
        <span className={styles.tl} />
        <span className={styles.tr} />
        <span className={styles.bl} />
        <span className={styles.br} />
      </div>
      <header className={styles.bar}>
        <Link href="/" className={styles.mark}>
          Sparring<span aria-hidden="true">/</span>Partner
        </Link>
        {right && <div className={styles.right}>{right}</div>}
      </header>
      {children}
      {index && (
        <p className={styles.rail} aria-hidden="true">
          {index}
        </p>
      )}
    </div>
  );
}
