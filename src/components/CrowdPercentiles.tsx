import { Surface } from "@/components/ui/Surface";
import { type CrowdPercentile, crowdLine } from "@/lib/crowd";
import styles from "./CrowdPercentiles.module.css";

/**
 * How the player did against tonight's crowd, a line per game that has a percentile (T328). No
 * names, no ranks; with no line to show there is no block.
 */
export function CrowdPercentiles({ percentiles, dayOpen }: { percentiles: CrowdPercentile[]; dayOpen: boolean }) {
  if (percentiles.length === 0) return null;
  return (
    <Surface as="section" aria-labelledby="crowd-heading">
      <h2 id="crowd-heading" className={styles.heading}>
        Against tonight&apos;s crowd
      </h2>
      <ul className={styles.lines}>
        {percentiles.map(({ challenge, percentile }) => (
          <li key={challenge}>{crowdLine(percentile, challenge, dayOpen)}</li>
        ))}
      </ul>
    </Surface>
  );
}
