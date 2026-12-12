import StatLab from "../page";

import { sectionMetadata } from "../navigation";

export const metadata = sectionMetadata("sandbox");

export default function SandboxPage() {
  return <StatLab view="sandbox" />;
}
