"use client";

import { useEffect } from "react";
import { CynicNotice } from "@/components/CynicNotice";
import { Button } from "@/components/ui/Button";
import { LinkButton } from "@/components/ui/LinkButton";
import { CYNIC_LINES } from "@/config/cynic";

/** Any page that throws (T319). The error's message stays in the console: it is not for visitors. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <CynicNotice headline="Well, that broke." line={CYNIC_LINES.pageError}>
      <Button onClick={retry}>Try again</Button>
      <LinkButton href="/" variant="secondary">
        Back to home
      </LinkButton>
    </CynicNotice>
  );
}
