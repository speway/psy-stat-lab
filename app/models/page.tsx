import StatLab from "../page";

import { sectionMetadata } from "../navigation";

export const metadata = sectionMetadata("models");

export default async function ModelsPage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { lesson } = await searchParams;
  return <StatLab initialLesson={lesson} view="models" />;
}
