"use client";

import { useMemo, useState } from "react";
import { fmt } from "./stat-calc";

function logFact(n: number): number {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log(i);
  return s;
}

function hypergeomP(a: number, b: number, c: number, d: number): number {
  const n = a + b + c + d;
  return Math.exp(
    logFact(a + b) +
      logFact(c + d) +
      logFact(a + c) +
      logFact(b + d) -
      logFact(n) -
      logFact(a) -
      logFact(b) -
      logFact(c) -
      logFact(d),
  );
}

function fisherExactTwoSided(a: number, b: number, c: number, d: number): number {
  const r1 = a + b;
  const r2 = c + d;
  const c1 = a + c;
  const n = r1 + r2;
  if (n === 0) return 1;
  const pObs = hypergeomP(a, b, c, d);
  const lo = Math.max(0, c1 - r2);
  const hi = Math.min(r1, c1);
  let p = 0;
  for (let x = lo; x <= hi; x++) {
    const px = hypergeomP(x, r1 - x, c1 - x, r2 - (c1 - x));
    if (px <= pObs * (1 + 1e-10)) p += px;
  }
  return Math.min(1, p);
}

function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function normCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

function chi2PValueDf1(chi2: number): number {
  if (chi2 <= 0) return 1;
  return Math.max(0, Math.min(1, 2 * (1 - normCdf(Math.sqrt(chi2)))));
}

const CHI_PRESETS = [
  {
    name: "КПТ vs лист ожидания → ремиссия",
    r1: "Группа КПТ",
    r2: "Лист ожидания",
    c1: "Есть ремиссия",
    c2: "Нет ремиссии",
    cells: [28, 12, 11, 29],
  },
  {
    name: "Привязанность × обращение за помощью",
    r1: "Надёжная привязанность",
    r2: "Избегающая привязанность",
    c1: "Обращались к психологу",
    c2: "Не обращались",
    cells: [34, 26, 14, 46],
  },
  {
    name: "Малая выборка: очно vs онлайн (E < 5)",
    r1: "Очная группа",
    r2: "Онлайн-группа",
    c1: "Завершили курс",
    c2: "Выбыли",
    cells: [9, 2, 3, 7],
  },
] as const;

const EFFECT_BENCHMARKS = [
  { label: "Слабый (0,20)", d: 0.2 },
  { label: "Средний (0,50)", d: 0.5 },
  { label: "Сильный (0,80)", d: 0.8 },
  { label: "Очень сильный (1,20)", d: 1.2 },
] as const;

export default function EffectChiLab() {
  const [tab, setTab] = useState<"chi2" | "effects">("chi2");
  const [r1, setR1] = useState<string>(CHI_PRESETS[0].r1);
  const [r2, setR2] = useState<string>(CHI_PRESETS[0].r2);
  const [c1, setC1] = useState<string>(CHI_PRESETS[0].c1);
  const [c2, setC2] = useState<string>(CHI_PRESETS[0].c2);
  const [a, setA] = useState<number>(CHI_PRESETS[0].cells[0]);
  const [b, setB] = useState<number>(CHI_PRESETS[0].cells[1]);
  const [c, setC] = useState<number>(CHI_PRESETS[0].cells[2]);
  const [dCell, setDCell] = useState<number>(CHI_PRESETS[0].cells[3]);

  const [cohenD, setCohenD] = useState(0.5);
  const [status, setStatus] = useState("");

  const chiStats = useMemo(() => {
    const aa = Math.max(0, Math.round(a));
    const bb = Math.max(0, Math.round(b));
    const cc = Math.max(0, Math.round(c));
    const dd = Math.max(0, Math.round(dCell));
    const row1 = aa + bb;
    const row2 = cc + dd;
    const col1 = aa + cc;
    const col2 = bb + dd;
    const n = row1 + row2;
    const e11 = n ? (row1 * col1) / n : 0;
    const e12 = n ? (row1 * col2) / n : 0;
    const e21 = n ? (row2 * col1) / n : 0;
    const e22 = n ? (row2 * col2) / n : 0;
    const minExp = Math.min(e11, e12, e21, e22);
    const denom = row1 * row2 * col1 * col2;
    const det = aa * dd - bb * cc;
    const chi2 = denom > 0 ? (n * det * det) / denom : 0;
    const yates = denom > 0 ? (n * Math.pow(Math.max(0, Math.abs(det) - n / 2), 2)) / denom : 0;
    const pChi = chi2PValueDf1(chi2);
    const pYates = chi2PValueDf1(yates);
    const pFisher = n > 0 && n <= 600 ? fisherExactTwoSided(aa, bb, cc, dd) : pChi;
    const phi = n > 0 ? Math.sqrt(chi2 / n) : 0;
    const adj = aa === 0 || bb === 0 || cc === 0 || dd === 0 ? 0.5 : 0;
    const or = ((aa + adj) * (dd + adj)) / ((bb + adj) * (cc + adj));
    const seLogOr = Math.sqrt(1 / (aa + adj) + 1 / (bb + adj) + 1 / (cc + adj) + 1 / (dd + adj));
    const orLo = Math.exp(Math.log(or) - 1.96 * seLogOr);
    const orHi = Math.exp(Math.log(or) + 1.96 * seLogOr);
    const rate1 = row1 ? (aa / row1) * 100 : 0;
    const rate2 = row2 ? (cc / row2) * 100 : 0;
    const useFisher = minExp < 5;
    const pStr = (p: number) => (p < 0.001 ? "p < 0,001" : `p = ${fmt(p, 3)}`);
    const apa = useFisher
      ? `Из-за малой ожидаемой частоты (min E = ${fmt(minExp, 1)} < 5) применён точный двусторонний критерий Фишера. Различия между «${r1}» (${fmt(rate1, 1)}%) и «${r2}» (${fmt(rate2, 1)}%) по исходу «${c1}» оказались ${pFisher < 0.05 ? "статистически значимыми" : "статистически незначимыми"} (${pStr(pFisher)}, φ = ${fmt(phi, 2)}, OR = ${fmt(or, 2)}, 95% ДИ [${fmt(orLo, 2)}; ${fmt(orHi, 2)}], N = ${n}).`
      : `Анализ таблицы сопряжённости 2×2 выявил ${pChi < 0.05 ? "статистически значимую связь" : "отсутствие статистически значимой связи"} между группой и исходом «${c1}»: χ²(1, N = ${n}) = ${fmt(chi2, 2)}, ${pStr(pChi)}, φ = ${fmt(phi, 2)}. В группе «${r1}» исход наблюдался у ${fmt(rate1, 1)}% против ${fmt(rate2, 1)}% в группе «${r2}» (OR = ${fmt(or, 2)}, 95% ДИ [${fmt(orLo, 2)}; ${fmt(orHi, 2)}]).`;
    return { n, row1, row2, col1, col2, minExp, chi2, yates, pChi, pYates, pFisher, phi, or, orLo, orHi, rate1, rate2, useFisher, apa };
  }, [a, b, c, dCell, r1, r2, c1]);

  const effectStats = useMemo(() => {
    const d = cohenD;
    const r = d / Math.sqrt(d * d + 4);
    const eta2 = r * r;
    const u3 = normCdf(d) * 100;
    const cles = normCdf(d / Math.SQRT2) * 100;
    const overlap = 2 * normCdf(-Math.abs(d) / 2) * 100;
    const nnt = d > 0.01 ? 1 / (2 * normCdf(d / Math.SQRT2) - 1) : Infinity;

    const buildCurve = (mean: number) =>
      Array.from({ length: 141 }, (_, i) => {
        const xVal = -3.2 + (i / 140) * 8.4;
        const px = (i / 140) * 440 + 20;
        const y = Math.exp(-0.5 * (xVal - mean) ** 2);
        const py = 136 - y * 104;
        return `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`;
      }).join(" ");

    const curve0 = buildCurve(0);
    const curve1 = buildCurve(d);
    const xPos = (xVal: number) => 20 + ((xVal + 3.2) / 8.4) * 440;
    return { r, eta2, u3, cles, overlap, nnt, curve0, curve1, m0X: xPos(0), m1X: xPos(d) };
  }, [cohenD]);

  function applyPreset(preset: (typeof CHI_PRESETS)[number]) {
    setR1(preset.r1);
    setR2(preset.r2);
    setC1(preset.c1);
    setC2(preset.c2);
    setA(preset.cells[0]);
    setB(preset.cells[1]);
    setC(preset.cells[2]);
    setDCell(preset.cells[3]);
    setStatus("Загружен пример: " + preset.name);
  }

  async function copyText(text: string, msg: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(msg);
    } catch {
      setStatus("Не удалось скопировать автоматически.");
    }
  }

  return (
    <section id="effects" className="sheet effect-chi-lab" aria-labelledby="effect-chi-title">
      <div className="sector-eyebrow">Категориальные данные и практическая значимость</div>
      <h2 id="effect-chi-title">Калькулятор χ² (2×2) и переводчик размеров эффекта</h2>
      <p>
        Проверяйте номинативные частоты (χ² Пирсона, точный тест Фишера и отношение шансов OR) и
        переводите размер эффекта d Коэна в понятные проценты превосходства и перекрытия распределений.
      </p>

      <div className="analyzer-modes" role="tablist" aria-label="Выбор инструмента">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "chi2"}
          onClick={() => setTab("chi2")}
        >
          Таблица сопряжённости 2×2 (χ² и Фишер)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "effects"}
          onClick={() => setTab("effects")}
        >
          Переводчик эффектов (d ↔ r ↔ η² ↔ CLES)
        </button>
      </div>

      {tab === "chi2" ? (
        <div className="effect-chi-body">
          <div className="analyzer-presets" role="group" aria-label="Учебные таблицы">
            {CHI_PRESETS.map((p) => (
              <button key={p.name} type="button" className="analyzer-pill" onClick={() => applyPreset(p)}>
                {p.name}
              </button>
            ))}
          </div>

          <div className="analyzer-results-grid">
            <div className="analyzer-stats-card">
              <strong>Ввод частот 2×2 (N = {chiStats.n})</strong>
              <div className="chi-matrix">
                <span className="chi-corner">Группа \ Исход</span>
                <input aria-label="Столбец 1" value={c1} onChange={(e) => setC1(e.target.value)} />
                <input aria-label="Столбец 2" value={c2} onChange={(e) => setC2(e.target.value)} />

                <input aria-label="Строка 1" value={r1} onChange={(e) => setR1(e.target.value)} />
                <input
                  type="number"
                  min={0}
                  max={5000}
                  aria-label={`${r1} — ${c1}`}
                  value={a}
                  onChange={(e) => setA(Number(e.target.value) || 0)}
                />
                <input
                  type="number"
                  min={0}
                  max={5000}
                  aria-label={`${r1} — ${c2}`}
                  value={b}
                  onChange={(e) => setB(Number(e.target.value) || 0)}
                />

                <input aria-label="Строка 2" value={r2} onChange={(e) => setR2(e.target.value)} />
                <input
                  type="number"
                  min={0}
                  max={5000}
                  aria-label={`${r2} — ${c1}`}
                  value={c}
                  onChange={(e) => setC(Number(e.target.value) || 0)}
                />
                <input
                  type="number"
                  min={0}
                  max={5000}
                  aria-label={`${r2} — ${c2}`}
                  value={dCell}
                  onChange={(e) => setDCell(Number(e.target.value) || 0)}
                />
              </div>

              <div className="chi-bars" aria-label="Сравнение долей исхода по группам">
                {[
                  [r1, chiStats.rate1, `${a}/${chiStats.row1}`],
                  [r2, chiStats.rate2, `${c}/${chiStats.row2}`],
                ].map(([label, pct, frac]) => (
                  <div key={String(label)} className="chi-bar-row">
                    <div className="chi-bar-head">
                      <span>{label}</span>
                      <strong>
                        {fmt(Number(pct), 1)}% ({frac})
                      </strong>
                    </div>
                    <div className="chi-bar-track" aria-hidden="true">
                      <div className="chi-bar-fill" style={{ width: `${Math.min(100, Number(pct))}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="analyzer-stats-card">
              <div className="analyzer-badge">
                Рекомендовано:{" "}
                <strong>{chiStats.useFisher ? "Точный критерий Фишера (min E < 5)" : "χ² Пирсона"}</strong>
              </div>
              <ul className="analyzer-metrics">
                <li>
                  χ² Пирсона = <strong>{fmt(chiStats.chi2, 2)}</strong> (p ={" "}
                  {chiStats.pChi < 0.001 ? "< 0,001" : fmt(chiStats.pChi, 3)})
                </li>
                <li>
                  С поправкой Йейтса: χ² = <strong>{fmt(chiStats.yates, 2)}</strong> (p ={" "}
                  {chiStats.pYates < 0.001 ? "< 0,001" : fmt(chiStats.pYates, 3)})
                </li>
                <li>
                  Точный тест Фишера (2-стор.): <strong>p = {chiStats.pFisher < 0.001 ? "< 0,001" : fmt(chiStats.pFisher, 3)}</strong>
                </li>
                <li>
                  Коэффициент φ / V Крамера = <strong>{fmt(chiStats.phi, 2)}</strong> · min E ={" "}
                  <strong>{fmt(chiStats.minExp, 1)}</strong>
                </li>
                <li>
                  Отношение шансов OR = <strong>{fmt(chiStats.or, 2)}</strong> (95% ДИ [{fmt(chiStats.orLo, 2)};{" "}
                  {fmt(chiStats.orHi, 2)}])
                </li>
              </ul>
              <div className="analyzer-spss">
                <span>Путь в SPSS:</span>{" "}
                <code>Анализ → Описательные статистики → Таблицы сопряжённости → Статистики (Хи-квадрат, Фи, Риск)</code>
              </div>
            </div>
          </div>

          <div className="analyzer-apa">
            <div className="analyzer-apa-head">
              <strong>Готовая формулировка по APA 7</strong>
              <button
                type="button"
                className="analyzer-pill"
                onClick={() => copyText(chiStats.apa, "Абзац по χ² / Фишеру скопирован.")}
              >
                Скопировать APA 7
              </button>
            </div>
            <p>{chiStats.apa}</p>
          </div>
        </div>
      ) : (
        <div className="effect-chi-body">
          <div className="analyzer-presets" role="group" aria-label="Ориентиры Коэна">
            {EFFECT_BENCHMARKS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="analyzer-pill"
                aria-pressed={Math.abs(cohenD - item.d) < 0.01}
                onClick={() => setCohenD(item.d)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="analyzer-results-grid">
            <div className="analyzer-chart-card">
              <label className="effect-slider-label">
                <span>
                  Размер эффекта <strong>d Коэна = {fmt(cohenD, 2)}</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={cohenD}
                  onChange={(e) => setCohenD(Number(e.target.value))}
                />
              </label>
              <svg viewBox="0 0 480 162" role="img" aria-label="Перекрытие двух нормальных распределений при заданном d Коэна">
                <line x1="20" y1="136" x2="460" y2="136" stroke="var(--sector-border)" strokeWidth="1.5" />
                <path d={`${effectStats.curve0} L460 136 L20 136 Z`} fill="color-mix(in srgb, var(--sector-muted) 18%, transparent)" />
                <path d={effectStats.curve0} fill="none" stroke="var(--sector-muted)" strokeWidth="2.2" />
                <path d={`${effectStats.curve1} L460 136 L20 136 Z`} fill="color-mix(in srgb, var(--sector-primary) 22%, transparent)" />
                <path d={effectStats.curve1} fill="none" stroke="var(--sector-primary)" strokeWidth="2.5" />
                <line x1={effectStats.m0X} y1="22" x2={effectStats.m0X} y2="136" stroke="var(--sector-muted)" strokeDasharray="4 3" />
                <line x1={effectStats.m1X} y1="22" x2={effectStats.m1X} y2="136" stroke="var(--sector-accent)" strokeWidth="2" />
                <text x={effectStats.m0X} y="152" textAnchor="middle" fontSize="11" fill="var(--sector-muted)">
                  Контроль (M₀)
                </text>
                <text x={Math.min(430, effectStats.m1X)} y="18" textAnchor="middle" fontSize="11" fill="var(--sector-primary)">
                  Эксп. (M₁)
                </text>
              </svg>
            </div>

            <div className="analyzer-stats-card">
              <strong>Эквивалентные показатели</strong>
              <ul className="analyzer-metrics">
                <li>
                  Корреляция r = <strong>{fmt(effectStats.r, 2)}</strong> · доля объяснённой дисперсии η² ={" "}
                  <strong>{fmt(effectStats.eta2 * 100, 1)}%</strong>
                </li>
                <li>
                  Коэффициент U₃ Коэна = <strong>{fmt(effectStats.u3, 1)}%</strong> (столько процентов контрольной
                  группы ниже среднего экспериментальной)
                </li>
                <li>
                  Вероятность превосходства (CLES) = <strong>{fmt(effectStats.cles, 1)}%</strong>
                </li>
                <li>
                  Перекрытие распределений = <strong>{fmt(effectStats.overlap, 1)}%</strong>
                </li>
                <li>
                  NNT (число участников для 1 дополнительного положительного исхода) ≈{" "}
                  <strong>{Number.isFinite(effectStats.nnt) ? fmt(effectStats.nnt, 1) : "∞"}</strong>
                </li>
              </ul>
              <p className="note">
                Простыми словами: если случайно взять по одному человеку из обеих групп, в{" "}
                <strong>{fmt(effectStats.cles, 0)}%</strong> пар результат окажется выше в экспериментальной группе.
              </p>
            </div>
          </div>
        </div>
      )}

      <p role="status" aria-live="polite" className="analyzer-status">
        {status}
      </p>
    </section>
  );
}
