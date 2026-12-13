import StatLab from "../page";

import { sectionMetadata } from "../navigation";

export const metadata = sectionMetadata("psychometrics");

export default async function PsychometricsPage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { lesson } = await searchParams;
  return <StatLab initialLesson={lesson} view="psychometrics" />;
}
