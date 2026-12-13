import StatLab from "../page";

import { sectionMetadata } from "../navigation";

export const metadata = sectionMetadata("multivariate");

export default async function MultivariatePage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { lesson } = await searchParams;
  return <StatLab initialLesson={lesson} view="multivariate" />;
}
