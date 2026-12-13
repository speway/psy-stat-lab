import StatLab from "../page";

import { sectionMetadata } from "../navigation";

export const metadata = sectionMetadata("basics");

export default async function BasicsPage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { lesson } = await searchParams;
  return <StatLab initialLesson={lesson} view="basics" />;
}
