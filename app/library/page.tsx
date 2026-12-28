import StatLab from "../page";
import { sectionMetadata } from "../navigation";

export const metadata = sectionMetadata("library");

export default function LibraryPage() {
  return <StatLab view="library" />;
}
