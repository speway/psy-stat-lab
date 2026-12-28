"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  computePairedSampleTests,
  computeSampleStats,
  computeTwoSampleTests,
  fmt,
  fmtP,
  studentTPValue,
} from "./stat-calc";

type Mode = "independent" | "paired" | "correlation";

interface Preset {
  id: string;
  label: string;
  mode: Mode;
  labelA: string;
  labelB: string;
  rawA: string;
  rawB: string;
  note: string;
}

const PRESETS: Preset[] = [
  {
    id: "cbt",
    label: "КПТ: тревожность до / после",
    mode: "paired",
    labelA: "До КПТ (STAI)",
    labelB: "После КПТ (STAI)",
    rawA: "54, 49, 61, 46, 58, 52, 63, 48, 55, 51, 59, 47, 60, 53, 56, 50",
    rawB: "44, 41, 50, 42, 47, 45, 51, 40, 46, 43, 49, 42, 48, 44, 47, 41",
    note: "Парные баллы ситуативной тревожности (n = 16) до и после 6 сессий когнитивно-поведенческой терапии.",
  },
  {
    id: "burnout",
    label: "Выгорание: офис vs удалёнка",
    mode: "independent",
    labelA: "Очный формат",
    labelB: "Удалённый формат",
    rawA: "31, 34, 28, 36, 33, 29, 38, 32, 35, 30, 37, 31, 34, 27, 33",
    rawB: "24, 27, 22, 29, 26, 25, 31, 23, 28, 25, 27, 21, 26, 24, 28",
    note: "Шкала эмоционального истощения (MBI) у специалистов двух форматов занятости.",
  },
  {
    id: "rt-outlier",
    label: "Время реакции с выбросом",
    mode: "independent",
    labelA: "Тихая аудитория (мс)",
    labelB: "Фоновый шум (мс)",
    rawA: "310, 325, 305, 332, 318, 328, 314, 322, 319, 329, 312, 324",
    rawB: "340, 355, 338, 362, 348, 352, 345, 359, 341, 350, 346, 790",
    note: "В группе «Фоновый шум» есть резкий выброс (790 мс) — переключите фильтр выбросов, чтобы увидеть проверку чувствительности.",
  },
  {
    id: "sleep-focus",
    label: "Сон и внимание (корреляция)",
    mode: "correlation",
    labelA: "Сон, часы",
    labelB: "Точность по Бурдону, %",
    rawA: "5.2, 5.8, 6.0, 6.3, 6.5, 6.8, 7.0, 7.2, 7.4, 7.5, 7.8, 8.0, 8.2, 8.4, 8.6, 9.0",
    rawB: "68, 72, 71, 76, 75, 79, 81, 83, 82, 86, 87, 89, 91, 90, 93, 94",
    note: "Связь продолжительности сна перед зачётом с точностью выполнения корректурной пробы.",
  },
  {
    id: "mitina-t4",
    label: "Задача 4 · Социодрама Морено",
    mode: "independent",
    labelA: "Протагонисты (%)",
    labelB: "Суфлёры (%)",
    rawA: "75, 30, 25, 10, 30, 20, 50",
    rawB: "10, 10, 15, 20, 30, 25, 5",
    note: "Реальные данные из практикума матметодов (Задача 4): малая выборка n = 7 + выброс 75%.",
  },
  {
    id: "mitina-t29",
    label: "Задача 29 · Локус контроля (УСК)",
    mode: "paired",
    labelA: "Инициатор развода",
    labelB: "Неинициатор развода",
    rawA: "9, 9, 9, 9, 9, 7.5, 7.5, 8, 8, 8, 8, 8, 8, 8, 7.5, 7.5, 7.5, 7.5, 7.5, 7, 7, 7, 7, 7, 7, 7, 7, 6.5, 6.5, 6.5, 6.5, 6, 5, 2.5",
    rawB: "8.5, 7.5, 7, 7, 7, 6.5, 6.5, 5, 5, 5, 4, 4, 4, 4, 3.5, 3.5, 3.5, 3.5, 3, 3, 3, 3, 3, 3, 3, 2.5, 2.5, 2, 2, 2, 2, 2, 1.5, 1.5",
    note: "Реальные данные из практикума (Задача 29, 34 пары): переключите режим «2 независимые» ↔ «Парные», чтобы сравнить SE и t.",
  },
];

function parseNumbers(raw: string): number[] {
  return raw
    .replace(/(\d),(\d)/g, "$1.$2")
    .split(/[\s;,\t\n]+/)
    .map((token) => Number(token.trim()))
    .filter((value) => Number.isFinite(value));
}

function findOutlierMask(values: number[]) {
  if (values.length < 4) return values.map(() => false);
  const stats = computeSampleStats(values);
  const lo = stats.q1 - 1.5 * stats.iqr;
  const hi = stats.q3 + 1.5 * stats.iqr;
  return values.map((v) => v < lo || v > hi);
}

function rankWithTies(values: number[]): number[] {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[indexed[k].i] = avg;
    i = j + 1;
  }
  return ranks;
}

function computePearson(x: number[], y: number[]) {
  const n = Math.min(x.length, y.length);
  if (n < 3) return null;
  const sx = computeSampleStats(x.slice(0, n));
  const sy = computeSampleStats(y.slice(0, n));
  if (sx.sd <= 1e-10 || sy.sd <= 1e-10) return null;
  let num = 0;
  for (let i = 0; i < n; i++) num += (x[i] - sx.mean) * (y[i] - sy.mean);
  const r = Math.max(-0.9999, Math.min(0.9999, num / ((n - 1) * sx.sd * sy.sd)));
  const df = n - 2;
  const t = r * Math.sqrt(df / Math.max(1e-9, 1 - r * r));
  const p = studentTPValue(t, df);
  return { r, r2: r * r, t, df, p, n };
}

function computeSpearman(x: number[], y: number[]) {
  const n = Math.min(x.length, y.length);
  if (n < 3) return null;
  return computePearson(rankWithTies(x.slice(0, n)), rankWithTies(y.slice(0, n)));
}

export default function DataAnalyzer() {
  const [mode, setMode] = useState<Mode>("independent");
  const [labelA, setLabelA] = useState(PRESETS[1].labelA);
  const [labelB, setLabelB] = useState(PRESETS[1].labelB);
  const [rawA, setRawA] = useState(PRESETS[1].rawA);
  const [rawB, setRawB] = useState(PRESETS[1].rawB);
  const [excludeOutliers, setExcludeOutliers] = useState(false);
  const [status, setStatus] = useState("");
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("statlab-loaded-task");
      if (!saved) return;
      const parsed = JSON.parse(saved) as {
        title?: string;
        mode?: Mode;
        labelA?: string;
        labelB?: string;
        rawA?: string;
        rawB?: string;
      };
      sessionStorage.removeItem("statlab-loaded-task");
      if (parsed.rawA && parsed.rawB && parsed.mode) {
        queueMicrotask(() => {
          setMode(parsed.mode!);
          setLabelA(parsed.labelA || "Группа 1");
          setLabelB(parsed.labelB || "Группа 2");
          setRawA(parsed.rawA!);
          setRawB(parsed.rawB!);
          setExcludeOutliers(false);
          setStatus(`Загружены реальные данные практикума: ${parsed.title || "Задача"}.`);
        });
      }
    } catch {
      /* ignore */
    }
  }, []);

  function loadPreset(preset: Preset) {
    setMode(preset.mode);
    setLabelA(preset.labelA);
    setLabelB(preset.labelB);
    setRawA(preset.rawA);
    setRawB(preset.rawB);
    setExcludeOutliers(false);
    setStatus("Загружен набор: " + preset.label);
  }

  function onFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const colA: number[] = [];
      const colB: number[] = [];
      let headerA = "";
      let headerB = "";
      lines.forEach((line, idx) => {
        const parts = line.split(/[;\t,]+/).map((p) => p.trim());
        const a = Number(parts[0]?.replace(",", "."));
        const b = Number(parts[1]?.replace(",", "."));
        if (idx === 0 && (!Number.isFinite(a) || !Number.isFinite(b))) {
          if (parts[0]) headerA = parts[0];
          if (parts[1]) headerB = parts[1];
          return;
        }
        if (Number.isFinite(a)) colA.push(a);
        if (Number.isFinite(b)) colB.push(b);
      });
      if (colA.length < 3 || colB.length < 3) {
        setStatus("В файле нужно минимум два столбца по 3 числовых значения.");
        return;
      }
      if (headerA) setLabelA(headerA);
      if (headerB) setLabelB(headerB);
      setRawA(colA.join(", "));
      setRawB(colB.join(", "));
      setExcludeOutliers(false);
      setStatus(`Импортировано из ${file.name}: ${colA.length} и ${colB.length} наблюдений.`);
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  const analysis = useMemo(() => {
    const fullA = parseNumbers(rawA);
    const fullB = parseNumbers(rawB);
    const maskA = findOutlierMask(fullA);
    const maskB = findOutlierMask(fullB);
    const outlierCount =
      maskA.filter(Boolean).length + maskB.filter(Boolean).length;

    let workA = fullA;
    let workB = fullB;
    if (excludeOutliers) {
      if (mode === "independent") {
        workA = fullA.filter((_, i) => !maskA[i]);
        workB = fullB.filter((_, i) => !maskB[i]);
      } else {
        const len = Math.min(fullA.length, fullB.length);
        const keptA: number[] = [];
        const keptB: number[] = [];
        for (let i = 0; i < len; i++) {
          if (!maskA[i] && !maskB[i]) {
            keptA.push(fullA[i]);
            keptB.push(fullB[i]);
          }
        }
        workA = keptA;
        workB = keptB;
      }
    }

    const statsA = computeSampleStats(workA);
    const statsB = computeSampleStats(workB);
    const skewed =
      Math.abs(statsA.skewness) > 1.0 || Math.abs(statsB.skewness) > 1.0;

    if (mode === "independent") {
      const valid = workA.length >= 3 && workB.length >= 3;
      const tests = valid ? computeTwoSampleTests(workA, workB) : null;
      const unequalVar = tests?.pLevene !== null && tests !== null && tests.pLevene < 0.05;
      const recommended = !tests
        ? "Недостаточно данных"
        : skewed || outlierCount > 0 && !excludeOutliers
          ? "U-критерий Манна — Уитни"
          : unequalVar
            ? "t-критерий Уэлча"
            : "t-критерий Стьюдента (или Уэлча по умолчанию)";
      const spssPath =
        skewed || (outlierCount > 0 && !excludeOutliers)
          ? "Analyze → Nonparametric Tests → Legacy Dialogs → 2 Independent Samples → Mann-Whitney U"
          : "Analyze → Compare Means → Independent-Samples T Test";
      let apa = "";
      if (tests && !tests.isDegenerate) {
        if (skewed || (outlierCount > 0 && !excludeOutliers)) {
          apa = `Сравнение групп «${labelA}» (Me = ${fmt(statsA.median, 2)}, IQR = ${fmt(statsA.iqr, 2)}, n = ${workA.length}) и «${labelB}» (Me = ${fmt(statsB.median, 2)}, IQR = ${fmt(statsB.iqr, 2)}, n = ${workB.length}) по U-критерию Манна — Уитни показало U = ${fmt(tests.uVal, 1)}, z = ${fmt(tests.zU, 2)}, p ${fmtP(tests.pU)}, рангово-бисериальный r = ${fmt(tests.rankBiserial, 2)}.`;
        } else if (unequalVar && tests.tWelch !== null && tests.dfWelch !== null && tests.pWelch !== null) {
          apa = `Поскольку дисперсии различаются (критерий Ливиня: p ${fmtP(tests.pLevene)}), применён t-критерий Уэлча. Группа «${labelA}» (M = ${fmt(statsA.mean, 2)}, SD = ${fmt(statsA.sd, 2)}, n = ${workA.length}) и «${labelB}» (M = ${fmt(statsB.mean, 2)}, SD = ${fmt(statsB.sd, 2)}, n = ${workB.length}): t(${fmt(tests.dfWelch, 1)}) = ${fmt(tests.tWelch, 2)}, p ${fmtP(tests.pWelch)}, g Хеджеса = ${fmt(tests.hedgesG ?? 0, 2)}.`;
        } else if (tests.tStudent !== null && tests.pStudent !== null) {
          apa = `Сравнение групп «${labelA}» (M = ${fmt(statsA.mean, 2)}, SD = ${fmt(statsA.sd, 2)}, n = ${workA.length}) и «${labelB}» (M = ${fmt(statsB.mean, 2)}, SD = ${fmt(statsB.sd, 2)}, n = ${workB.length}) по t-критерию Стьюдента: t(${tests.dfStudent}) = ${fmt(tests.tStudent, 2)}, p ${fmtP(tests.pStudent)}, d Коэна = ${fmt(tests.cohenD ?? 0, 2)} (Ливинь: p ${fmtP(tests.pLevene ?? 1)}).`;
        }
      }
      return {
        fullA,
        fullB,
        workA,
        workB,
        maskA,
        maskB,
        outlierCount,
        statsA,
        statsB,
        skewed,
        recommended,
        spssPath,
        apa,
        independent: tests,
        paired: null,
        corr: null,
      };
    }

    if (mode === "paired") {
      const len = Math.min(workA.length, workB.length);
      const pairs = Array.from({ length: len }, (_, i) => ({
        id: i + 1,
        before: workA[i],
        after: workB[i],
        diff: workB[i] - workA[i],
      }));
      const tests = len >= 3 ? computePairedSampleTests(pairs) : null;
      const recommended = !tests
        ? "Нужно минимум 3 пары"
        : skewed
          ? "Критерий Уилкоксона (с проверкой парным t)"
          : "Парный t-критерий Стьюдента";
      const spssPath = skewed
        ? "Analyze → Nonparametric Tests → Legacy Dialogs → 2 Related Samples → Wilcoxon"
        : "Analyze → Compare Means → Paired-Samples T Test";
      const apa =
        tests && !tests.isDegenerate && tests.tVal !== null && tests.pVal !== null
          ? `Изменение между замерами «${labelA}» (M = ${fmt(tests.meanBefore, 2)}, SD = ${fmt(tests.sdBefore, 2)}) и «${labelB}» (M = ${fmt(tests.meanAfter, 2)}, SD = ${fmt(tests.sdAfter, 2)}, n = ${tests.n}) составило ΔM = ${fmt(tests.meanDiff, 2)} (95% ДИ [${fmt(tests.ciLower ?? 0, 2)}; ${fmt(tests.ciUpper ?? 0, 2)}]), t(${tests.df}) = ${fmt(tests.tVal, 2)}, p ${fmtP(tests.pVal)}, dz = ${fmt(tests.cohenDz ?? 0, 2)}.`
          : "";
      return {
        fullA,
        fullB,
        workA: workA.slice(0, len),
        workB: workB.slice(0, len),
        maskA,
        maskB,
        outlierCount,
        statsA,
        statsB,
        skewed,
        recommended,
        spssPath,
        apa,
        independent: null,
        paired: tests,
        corr: null,
      };
    }

    const len = Math.min(workA.length, workB.length);
    const pearson = computePearson(workA.slice(0, len), workB.slice(0, len));
    const spearman = computeSpearman(workA.slice(0, len), workB.slice(0, len));
    const useSpearman = skewed || (outlierCount > 0 && !excludeOutliers);
    const recommended = !pearson
      ? "Нужно минимум 3 пары (X, Y)"
      : useSpearman
        ? "Ранговая корреляция ρ Спирмена"
        : "Линейная корреляция r Пирсона";
    const spssPath = useSpearman
      ? "Analyze → Correlate → Bivariate → Spearman"
      : "Analyze → Correlate → Bivariate → Pearson";
    const chosen = useSpearman ? spearman : pearson;
    const apa = chosen
      ? `Связь между «${labelA}» (M = ${fmt(statsA.mean, 2)}, SD = ${fmt(statsA.sd, 2)}) и «${labelB}» (M = ${fmt(statsB.mean, 2)}, SD = ${fmt(statsB.sd, 2)}, n = ${chosen.n}) оценена через ${useSpearman ? "коэффициент Спирмена" : "коэффициент Пирсона"}: ${useSpearman ? "ρ" : "r"}(${chosen.df}) = ${fmt(chosen.r, 2)}, p ${fmtP(chosen.p)}, R² = ${fmt(chosen.r2 * 100, 1)}%.`
      : "";
    return {
      fullA,
      fullB,
      workA: workA.slice(0, len),
      workB: workB.slice(0, len),
      maskA,
      maskB,
      outlierCount,
      statsA,
      statsB,
      skewed,
      recommended,
      spssPath,
      apa,
      independent: null,
      paired: null,
      corr: { pearson, spearman },
    };
  }, [rawA, rawB, mode, excludeOutliers, labelA, labelB]);

  async function copyApa() {
    if (!analysis.apa) return;
    try {
      await navigator.clipboard.writeText(analysis.apa);
      setStatus("Абзац APA скопирован в буфер обмена.");
    } catch {
      setStatus("Скопируйте текст вручную из блока ниже.");
    }
  }

  function downloadSvg() {
    const svg = svgRef.current;
    if (!svg) return;
    const blob = new Blob([svg.outerHTML], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `statlab-${mode}.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    setStatus("График сохранён в формате SVG.");
  }

  // Visual coordinate bounds for boxplot / scatter SVG
  const allVals = [...analysis.fullA, ...analysis.fullB];
  const minVal = allVals.length ? Math.min(...allVals) : 0;
  const maxVal = allVals.length ? Math.max(...allVals) : 100;
  const span = Math.max(1e-6, maxVal - minVal);
  const mapX = (v: number) => 46 + ((v - minVal) / span) * 490;

  const xMin = analysis.fullA.length ? Math.min(...analysis.fullA) : 0;
  const xMax = analysis.fullA.length ? Math.max(...analysis.fullA) : 10;
  const yMin = analysis.fullB.length ? Math.min(...analysis.fullB) : 0;
  const yMax = analysis.fullB.length ? Math.max(...analysis.fullB) : 10;
  const scatterX = (v: number) => 56 + ((v - xMin) / Math.max(1e-6, xMax - xMin)) * 470;
  const scatterY = (v: number) => 186 - ((v - yMin) / Math.max(1e-6, yMax - yMin)) * 144;

  return (
    <section
      className="sheet analyzer"
      id="analyzer"
      aria-labelledby="analyzer-title"
    >
      <div className="sector-eyebrow">Живой анализатор данных · 100% в браузере</div>
      <h2 id="analyzer-title">
        Вставьте свои числа из Excel или CSV — получите критерий, график и абзац APA
      </h2>
      <p>
        Данные не отправляются на сервер. Вставьте два ряда значений через пробел,
        запятую или перенос строки либо загрузите таблицу CSV из двух столбцов.
      </p>

      <div className="analyzer-presets" role="group" aria-label="Учебные наборы данных">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="analyzer-pill"
            onClick={() => loadPreset(preset)}
          >
            {preset.label}
          </button>
        ))}
        <label className="analyzer-upload">
          Загрузить CSV
          <input
            type="file"
            accept=".csv,.txt,text/csv"
            onChange={onFileUpload}
            aria-label="Загрузить CSV файл с двумя столбцами чисел"
          />
        </label>
      </div>

      <div className="analyzer-modes" role="group" aria-label="Тип сравнения">
        {(
          [
            ["independent", "2 независимые группы"],
            ["paired", "Парные «до / после»"],
            ["correlation", "Корреляция X и Y"],
          ] as const
        ).map(([id, text]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
          >
            {text}
          </button>
        ))}
      </div>

      <div className="analyzer-inputs">
        <label>
          <span>Название ряда A</span>
          <input
            type="text"
            value={labelA}
            onChange={(e) => setLabelA(e.target.value)}
            maxLength={48}
          />
          <textarea
            rows={3}
            value={rawA}
            onChange={(e) => setRawA(e.target.value)}
            aria-label="Значения ряда A"
            placeholder="Например: 31, 34, 28, 36, 33..."
          />
        </label>
        <label>
          <span>Название ряда B</span>
          <input
            type="text"
            value={labelB}
            onChange={(e) => setLabelB(e.target.value)}
            maxLength={48}
          />
          <textarea
            rows={3}
            value={rawB}
            onChange={(e) => setRawB(e.target.value)}
            aria-label="Значения ряда B"
            placeholder="Например: 24, 27, 22, 29, 26..."
          />
        </label>
      </div>

      <div className="analyzer-sensitivity">
        <label className="analyzer-toggle">
          <input
            type="checkbox"
            checked={excludeOutliers}
            onChange={(e) => setExcludeOutliers(e.target.checked)}
          />
          <span>
            Исключить выбросы (правило Тьюки 1,5 × IQR) · обнаружено:{" "}
            <strong>{analysis.outlierCount}</strong>
          </span>
        </label>
        <span className="analyzer-badge">
          Авто-выбор: <strong>{analysis.recommended}</strong>
        </span>
      </div>

      <div className="analyzer-results-grid">
        <div className="analyzer-chart-card">
          <div className="analyzer-chart-head">
            <strong>
              {mode === "correlation"
                ? "Диаграмма рассеяния (X и Y)"
                : "Ящик с усами и точки участников (красным — выбросы)"}
            </strong>
            <button type="button" onClick={downloadSvg}>
              Скачать график (SVG)
            </button>
          </div>
          <svg
            ref={svgRef}
            viewBox="0 0 580 220"
            role="img"
            aria-label={
              mode === "correlation"
                ? "Диаграмма рассеяния для введённых значений"
                : "Сравнительный ящик с усами и индивидуальные наблюдения"
            }
          >
            <rect width="580" height="220" rx="8" fill="var(--sector-card)" />
            {mode === "correlation" ? (
              <>
                <line x1="56" y1="186" x2="526" y2="186" stroke="var(--sector-border)" strokeWidth="1.5" />
                <line x1="56" y1="36" x2="56" y2="186" stroke="var(--sector-border)" strokeWidth="1.5" />
                {analysis.fullA.slice(0, Math.min(analysis.fullA.length, analysis.fullB.length)).map((vx, i) => {
                  const vy = analysis.fullB[i];
                  const isOut = analysis.maskA[i] || analysis.maskB[i];
                  const dimmed = excludeOutliers && isOut;
                  return (
                    <circle
                      key={i}
                      cx={scatterX(vx)}
                      cy={scatterY(vy)}
                      r={isOut ? 5.5 : 4.2}
                      fill={isOut ? "var(--sector-accent)" : "var(--sector-primary)"}
                      opacity={dimmed ? 0.22 : 0.88}
                    />
                  );
                })}
                <text x="290" y="210" textAnchor="middle" fontSize="12" fill="var(--sector-muted)">
                  {labelA}
                </text>
                <text x="18" y="112" textAnchor="middle" fontSize="12" fill="var(--sector-muted)" transform="rotate(-90 18 112)">
                  {labelB}
                </text>
              </>
            ) : (
              <>
                <line x1="46" y1="186" x2="536" y2="186" stroke="var(--sector-border)" strokeWidth="1.5" />
                <text x="46" y="205" fontSize="11" fill="var(--sector-muted)">
                  {fmt(minVal, 1)}
                </text>
                <text x="291" y="205" textAnchor="middle" fontSize="11" fill="var(--sector-muted)">
                  {fmt((minVal + maxVal) / 2, 1)}
                </text>
                <text x="536" y="205" textAnchor="end" fontSize="11" fill="var(--sector-muted)">
                  {fmt(maxVal, 1)}
                </text>
                {(
                  [
                    {
                      name: labelA,
                      full: analysis.fullA,
                      mask: analysis.maskA,
                      stats: analysis.statsA,
                      y: 64,
                      color: "var(--sector-primary)",
                    },
                    {
                      name: labelB,
                      full: analysis.fullB,
                      mask: analysis.maskB,
                      stats: analysis.statsB,
                      y: 138,
                      color: "var(--sector-gold)",
                    },
                  ] as const
                ).map((row) => (
                  <g key={row.name}>
                    <text x="46" y={row.y - 26} fontSize="12" fontWeight="600" fill="var(--sector-fg)">
                      {row.name} (n = {row.full.length})
                    </text>
                    <line
                      x1={mapX(row.stats.min)}
                      y1={row.y}
                      x2={mapX(row.stats.max)}
                      y2={row.y}
                      stroke={row.color}
                      strokeWidth="1.8"
                      opacity="0.7"
                    />
                    <rect
                      x={mapX(row.stats.q1)}
                      y={row.y - 16}
                      width={Math.max(4, mapX(row.stats.q3) - mapX(row.stats.q1))}
                      height="32"
                      rx="4"
                      fill={row.color}
                      fillOpacity="0.16"
                      stroke={row.color}
                      strokeWidth="2"
                    />
                    <line
                      x1={mapX(row.stats.median)}
                      y1={row.y - 17}
                      x2={mapX(row.stats.median)}
                      y2={row.y + 17}
                      stroke={row.color}
                      strokeWidth="3"
                    />
                    {row.full.map((v, idx) => {
                      const isOut = row.mask[idx];
                      const jitter = ((idx % 5) - 2) * 4;
                      return (
                        <circle
                          key={idx}
                          cx={mapX(v)}
                          cy={row.y + jitter}
                          r={isOut ? 5 : 3.2}
                          fill={isOut ? "var(--sector-accent)" : row.color}
                          opacity={excludeOutliers && isOut ? 0.2 : 0.9}
                        />
                      );
                    })}
                  </g>
                ))}
              </>
            )}
          </svg>
        </div>

        <div className="analyzer-stats-card">
          <h3>Описательная статистика и критерии</h3>
          <div className="analyzer-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ряд</th>
                  <th>n</th>
                  <th>M ± SD</th>
                  <th>Me (IQR)</th>
                  <th>Асимм.</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{labelA}</td>
                  <td>{analysis.workA.length}</td>
                  <td>
                    {fmt(analysis.statsA.mean, 2)} ± {fmt(analysis.statsA.sd, 2)}
                  </td>
                  <td>
                    {fmt(analysis.statsA.median, 2)} ({fmt(analysis.statsA.iqr, 2)})
                  </td>
                  <td>{fmt(analysis.statsA.skewness, 2)}</td>
                </tr>
                <tr>
                  <td>{labelB}</td>
                  <td>{analysis.workB.length}</td>
                  <td>
                    {fmt(analysis.statsB.mean, 2)} ± {fmt(analysis.statsB.sd, 2)}
                  </td>
                  <td>
                    {fmt(analysis.statsB.median, 2)} ({fmt(analysis.statsB.iqr, 2)})
                  </td>
                  <td>{fmt(analysis.statsB.skewness, 2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {analysis.independent && !analysis.independent.isDegenerate && (
            <ul className="analyzer-metrics">
              <li>
                <strong>t Уэлча:</strong>{" "}
                t({fmt(analysis.independent.dfWelch ?? 0, 1)}) ={" "}
                {fmt(analysis.independent.tWelch ?? 0, 2)}, p{" "}
                {fmtP(analysis.independent.pWelch ?? 1)} · g ={" "}
                {fmt(analysis.independent.hedgesG ?? 0, 2)}
              </li>
              <li>
                <strong>U Манна — Уитни:</strong> U ={" "}
                {fmt(analysis.independent.uVal, 1)}, z ={" "}
                {fmt(analysis.independent.zU, 2)}, p{" "}
                {fmtP(analysis.independent.pU)} · r ={" "}
                {fmt(analysis.independent.rankBiserial, 2)}
              </li>
              <li>
                <strong>Равенство дисперсий (Ливинь):</strong> p{" "}
                {fmtP(analysis.independent.pLevene ?? 1)}
              </li>
            </ul>
          )}

          {analysis.paired && !analysis.paired.isDegenerate && (
            <ul className="analyzer-metrics">
              <li>
                <strong>Парный t-критерий:</strong> t({analysis.paired.df}) ={" "}
                {fmt(analysis.paired.tVal ?? 0, 2)}, p{" "}
                {fmtP(analysis.paired.pVal ?? 1)} · dz ={" "}
                {fmt(analysis.paired.cohenDz ?? 0, 2)}
              </li>
              <li>
                <strong>Средний сдвиг ΔM:</strong>{" "}
                {fmt(analysis.paired.meanDiff, 2)} (95% ДИ [
                {fmt(analysis.paired.ciLower ?? 0, 2)};{" "}
                {fmt(analysis.paired.ciUpper ?? 0, 2)}])
              </li>
              <li>
                <strong>Связь замеров:</strong> r ={" "}
                {fmt(analysis.paired.r ?? 0, 2)}
              </li>
            </ul>
          )}

          {analysis.corr?.pearson && analysis.corr?.spearman && (
            <ul className="analyzer-metrics">
              <li>
                <strong>Пирсон r:</strong> r({analysis.corr.pearson.df}) ={" "}
                {fmt(analysis.corr.pearson.r, 2)}, p{" "}
                {fmtP(analysis.corr.pearson.p)} · R² ={" "}
                {fmt(analysis.corr.pearson.r2 * 100, 1)}%
              </li>
              <li>
                <strong>Спирмен ρ:</strong> ρ({analysis.corr.spearman.df}) ={" "}
                {fmt(analysis.corr.spearman.r, 2)}, p{" "}
                {fmtP(analysis.corr.spearman.p)}
              </li>
            </ul>
          )}

          <p className="analyzer-spss">
            <strong>Путь в SPSS:</strong> <code>{analysis.spssPath}</code>
          </p>
        </div>
      </div>

      {analysis.apa && (
        <div className="analyzer-apa">
          <div className="analyzer-apa-head">
            <strong>Готовый абзац для курсовой / диплома (APA 7)</strong>
            <button type="button" className="primary" onClick={copyApa}>
              Скопировать APA-отчёт
            </button>
          </div>
          <p>{analysis.apa}</p>
        </div>
      )}
      <p role="status" aria-live="polite" className="analyzer-status">
        {status}
      </p>
    </section>
  );
}
