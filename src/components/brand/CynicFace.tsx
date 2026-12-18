import type { CSSProperties } from "react";
import styles from "./CynicFace.module.css";
import { Keyhole } from "./Keyhole";

export type FaceBox = { x: number; y: number; w: number; h: number };

/**
 * Where each part of the 64 x 54 face sits, in CSS px from its top-left. The keyhole is the mouth,
 * below and between the eyes: never an eye behind it (UI guidelines v4).
 */
export const FACE_LAYOUT = {
  leftEye: { x: 13, y: 6, w: 13, h: 9 },
  rightEye: { x: 37, y: 5, w: 10, h: 10 },
  monocle: { x: 31, y: -1, w: 18, h: 18 },
  mouth: { x: 22, y: 34, w: 14, h: 20 },
} as const satisfies Record<string, FaceBox>;

const place = ({ x, y, w, h }: FaceBox): CSSProperties => ({ left: x, top: y, width: w, height: h });

/** Cynic's face mark: an oval left eye, a round right eye in a gold monocle, and the keyhole mouth. */
export function CynicFace({ className }: { className?: string }) {
  const { leftEye, rightEye, monocle, mouth } = FACE_LAYOUT;
  return (
    <div className={[styles.face, className ?? ""].filter(Boolean).join(" ")} aria-hidden="true">
      <span data-part="eye" className={styles.eye} style={place(leftEye)} />
      <span data-part="eye" className={styles.eye} style={place(rightEye)} />
      <span data-part="monocle" className={styles.monocle} style={place(monocle)} />
      {/* The monocle's chain curves out and down behind the cheek towards the ear. */}
      <svg data-part="chain" className={styles.chain} width="64" height="54" viewBox="0 0 64 54" focusable="false">
        <path d="M45 16 C49 24 55 30 54 46" />
      </svg>
      <span data-part="mouth" className={styles.mouth} style={place(mouth)}>
        <Keyhole size={mouth.w} glow />
      </span>
    </div>
  );
}
