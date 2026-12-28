export const navigation = [
  { view: "basics", label: "Основы", href: "/basics" },
  { view: "sandbox", label: "Песочница", href: "/sandbox" },
  { view: "methods", label: "Критерии", href: "/methods" },
  { view: "library", label: "База знаний", href: "/library" },
  { view: "guides", label: "Гайды SPSS", href: "/guides" },
  { view: "models", label: "Модели", href: "/models" },
  { view: "psychometrics", label: "Психометрика", href: "/psychometrics" },
  { view: "multivariate", label: "Многомерные", href: "/multivariate" },
  { view: "practice", label: "Практикум", href: "/practice" },
] as const;

export type Section = (typeof navigation)[number]["view"];

export function sectionMetadata(view: Section) {
  const item = navigation.find((entry) => entry.view === view)!;
  return {
    title: `${item.label} — СтатЛаб`,
    alternates: { canonical: item.href },
  };
}
