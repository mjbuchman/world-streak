"use client";

import { Button } from "@/components/ui/Button";
import { Surface } from "@/components/ui/Surface";
import { reloadPage } from "@/lib/reloadPage";

/**
 * /play when its server lookups fail (the database is unreachable, for example): a calm message
 * and a way to try again, instead of the framework's error screen (T69). Reload is a full page
 * load (T344): refreshing the router and re-rendering kept the stale client state and looped.
 */
export default function PlayError() {
  return (
    <Surface>
      <p role="alert">Today&apos;s challenge could not be loaded. Your attempt is safe. Please try again.</p>
      <Button onClick={reloadPage}>Reload</Button>
    </Surface>
  );
}
