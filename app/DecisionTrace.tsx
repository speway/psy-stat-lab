"use client";

import { useEffect, useRef } from "react";
import { methods, type Key } from "./course";
import CopyButton from "./CopyButton";
import { seal } from "./stat-lottie";

const compare = "Compare Means → ";
const independent = compare + "Independent-Samples T Test";
const paired = "Nonparametric Tests → Legacy Dialogs → 2 Related Samples → ";
const tables = "Descriptive Statistics → Crosstabs → Statistics → Chi-square";
const paths = {
  student: independent,
  welch: independent,
  paired: compare + "Paired-Samples T Test",
  anova: compare + "One-Way ANOVA",
  welchF: compare + "One-Way ANOVA → Options → Welch",
  wilcoxon: paired + "Wilcoxon",
  signs: paired + "Sign",
  mcnemar: paired + "McNemar",
  mann: "Nonparametric Tests → Legacy Dialogs → 2 Independent Samples → Mann-Whitney U",
  kruskal:
    "Nonparametric Tests → Legacy Dialogs → K Independent Samples → Kruskal-Wallis H",
  chi: tables,
  fisher: tables,
  pearson: "Correlate → Bivariate → Pearson",
  spearman: "Correlate → Bivariate → Spearman",
};
export type PickedTest = keyof typeof paths & Key;

function Seal() {
  const container = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let disposed = false;
    let animation: import("lottie-web").AnimationItem | undefined;
    import("lottie-web").then(({ default: lottie }) => {
      if (disposed || !container.current) return;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      animation = lottie.loadAnimation({
        container: container.current,
        renderer: "svg",
        loop: false,
        autoplay: !reduced,
        animationData: structuredClone(seal),
      });
      if (reduced) animation.goToAndStop(23, true);
    });
    return () => {
      disposed = true;
      animation?.destroy();
    };
  }, []);
  return <span ref={container} aria-hidden className="trace-seal" />;
}

export default function DecisionTrace({
  code,
  scale,
  design,
  assumption,
}: {
  code: PickedTest;
  scale: string;
  design: string;
  assumption: string;
}) {
  const method = methods[code];
  const condition =
    code === "paired"
      ? "Оцениваем распределение парных разностей."
      : ["student", "welch", "anova", "welchF"].includes(code)
        ? "Проверьте нормальность остатков внутри групп."
        : code === "pearson"
          ? "Для точного теста корреляции предполагается совместная нормальность."
          : "Нормальность исходных значений не требуется.";
  const apa =
    "Для анализа выбран метод «" + method.name + "» (" + method.apa + ").";
  return (
    <div className="sector-trace">
      {[
        ["Шкала измерения", scale],
        ["Структура групп", design],
        ["Нормальность", condition + " " + assumption],
        ["Выбранный критерий", method.name],
      ].map(([title, value], i) => (
        <div
          className="sector-trace-node"
          key={title}
          data-state={i === 3 ? "active" : "pass"}
        >
          <span className="sector-trace-dot">0{i + 1}</span>
          <div>
            <b>{title}</b>
            <p>{value}</p>
          </div>
          {i === 3 && <Seal key={code} />}
        </div>
      ))}
      <div className="sheet">
        <b>SPSS · Analyze → {paths[code]}</b>
        {["student", "welch"].includes(code) && (
          <p>
            Строка «Equal variances {code === "welch" ? "not " : ""}assumed».
          </p>
        )}
        {code === "fisher" && (
          <p>
            Для таблицы 2 × 2 читайте Fisher’s Exact Test, Exact Sig. (2-sided).
          </p>
        )}
        <p>{apa}</p>
        <CopyButton
          key={code}
          text={apa}
          label="Скопировать шаблон APA"
          className="sector-btn-outline"
        />
      </div>
    </div>
  );
}
