import styles from "./Keyhole.module.css";

type KeyholeProps = {
  /** Width in CSS px; the height follows the keyhole's 26 x 38 proportions. */
  size: number;
  /** Any CSS colour, normally a token. */
  fill?: string;
  /** A soft red glow round the keyhole. */
  glow?: boolean;
  className?: string;
};

/** The brand mark, and Cynic's mouth. The one place the keyhole is drawn. */
export function Keyhole({ size, fill = "var(--fs-color-red)", glow = false, className }: KeyholeProps) {
  const classes = [styles.keyhole, glow ? styles.glow : "", className ?? ""].filter(Boolean).join(" ");
  return (
    <svg
      className={classes}
      width={size}
      height={Math.round((size * 38) / 26)}
      viewBox="0 0 26 38"
      fill={fill}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="13" cy="11" r="9" />
      <path d="M8 17 L18 17 L21 37 L5 37 Z" />
    </svg>
  );
}
