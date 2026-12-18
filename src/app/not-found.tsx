import type { Metadata } from "next";
import { CynicNotice } from "@/components/CynicNotice";
import { LinkButton } from "@/components/ui/LinkButton";
import { CYNIC_LINES } from "@/config/cynic";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <CynicNotice headline="Wrong door." line={CYNIC_LINES.notFound}>
      <LinkButton href="/">Back to home</LinkButton>
    </CynicNotice>
  );
}
