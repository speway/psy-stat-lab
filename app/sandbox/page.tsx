import StatLab from "../page";

import { sectionMetadata } from "../navigation";

export const metadata = sectionMetadata("sandbox");

export default async function SandboxPage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { lesson } = await searchParams;
  return <StatLab initialLesson={lesson} view="sandbox" />;
}
