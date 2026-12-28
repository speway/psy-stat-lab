"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  THEORY_CARDS,
  THEORY_MODULES,
  WORKBOOK_TASKS,
  MITINA_KEY_NODES,
  RED_FLAG_QUIZ,
  type WorkbookTask,
} from "./knowledge-data";
import { fmt } from "./stat-calc";

type TabId = "theory" | "tasks" | "key" | "flags" | "tools";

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

function twoSidedNormalP(z: number): number {
  return Math.max(0, Math.min(1, 1 - erf(Math.abs(z) / Math.SQRT2)));
}

const TASK_FILTERS = [
  ["all", `Все задачи (${WORKBOOK_TASKS.length})`],
  ["independent", "Независимые (U / t)"],
  ["paired", "Связанные (T / t)"],
  ["correlation", "Корреляции (r / rs)"],
  ["anova", "ANOVA (F / H)"],
  ["chi2", "Кросс-табуляция (χ²)"],
  ["regression", "Регрессия"],
  ["factor", "Факторный анализ"],
] as const;

export default function KnowledgeBase() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("theory");
  const [status, setStatus] = useState("");

  // Tab 1: Theory
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  // Tab 2: Workbook tasks
  const [taskFilter, setTaskFilter] = useState<string>("all");
  const [taskAnswers, setTaskAnswers] = useState<Record<string, number>>({});
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});

  // Tab 3: Interactive Mitina Decision Key
  const [trail, setTrail] = useState<{ nodeId: string; choice: string }[]>([]);
  const [currentNodeId, setCurrentNodeId] = useState<string>("root");
  const [keyResult, setKeyResult] = useState<{
    primary: string;
    alternative?: string;
    spss: string;
    caution: string;
  } | null>(null);

  // Tab 4: Red Flags Quiz
  const [flagPicks, setFlagPicks] = useState<Record<string, number>>({});

  // Tab 5: Two-correlation Fisher Z + EFA sample/loading calculator
  const [r1, setR1] = useState(0.58);
  const [n1, setN1] = useState(50);
  const [r2, setR2] = useState(0.24);
  const [n2, setN2] = useState(55);
  const [efaN, setEfaN] = useState(180);
  const [efaItems, setEfaItems] = useState(20);

  const filteredTheory = useMemo(() => {
    const q = query.trim().toLowerCase();
    return THEORY_CARDS.filter((c) => {
      if (moduleFilter !== "all" && c.module !== moduleFilter) return false;
      if (!q) return true;
      return `${c.title} ${c.summary} ${c.badge} ${c.points.join(" ")} ${c.spssPath ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [moduleFilter, query]);

  const filteredTasks = useMemo(
    () =>
      taskFilter === "all"
        ? WORKBOOK_TASKS
        : WORKBOOK_TASKS.filter((t) => t.category === taskFilter),
    [taskFilter],
  );

  const fisherComparison = useMemo(() => {
    const cr1 = Math.max(-0.995, Math.min(0.995, r1));
    const cr2 = Math.max(-0.995, Math.min(0.995, r2));
    const cn1 = Math.max(5, Math.round(n1));
    const cn2 = Math.max(5, Math.round(n2));
    const z1 = 0.5 * Math.log((1 + cr1) / (1 - cr1));
    const z2 = 0.5 * Math.log((1 + cr2) / (1 - cr2));
    const sdExact = Math.sqrt(1 / (cn1 - 3) + 1 / (cn2 - 3));
    const sdHandout = Math.sqrt(1 / cn1 + 1 / cn2);
    const zExact = Math.abs(z1 - z2) / sdExact;
    const zHandout = Math.abs(z1 - z2) / sdHandout;
    const pExact = twoSidedNormalP(zExact);
    const pHandout = twoSidedNormalP(zHandout);
    const df = cn1 + cn2 - 2;
    const excelFormula = `=СТЬЮДРАСП(ABS(ФИШЕР(${fmt(cr1, 2).replace(",", ".")})-ФИШЕР(${fmt(cr2, 2).replace(",", ".")}))/КОРЕНЬ(1/${cn1}+1/${cn2}); ${df}; 2)`;
    const verdict =
      pExact < 0.05
        ? `Различие между коэффициентами корреляции (r₁ = ${fmt(cr1, 2)}, N₁ = ${cn1} и r₂ = ${fmt(cr2, 2)}, N₂ = ${cn2}) статистически значимо (z Фишера = ${fmt(zExact, 2)}; p = ${pExact < 0.001 ? "< 0,001" : fmt(pExact, 3)}).`
        : `Статистически значимого различия между корреляциями (r₁ = ${fmt(cr1, 2)}, N₁ = ${cn1} и r₂ = ${fmt(cr2, 2)}, N₂ = ${cn2}) не выявлено (z Фишера = ${fmt(zExact, 2)}; p = ${fmt(pExact, 3)}).`;
    return { z1, z2, sdExact, sdHandout, zExact, zHandout, pExact, pHandout, df, excelFormula, verdict };
  }, [r1, n1, r2, n2]);

  const efaCheck = useMemo(() => {
    const N = Math.max(20, Math.round(efaN));
    const p = Math.max(3, Math.round(efaItems));
    const ratio = N / p;
    const minLoading = N > 2 ? 5.152 / Math.sqrt(N - 2) : 0.7;
    const rules = [
      { name: "ИКП ≥ 5 (минимум 5 чел. на переменную)", pass: ratio >= 5, detail: `сейчас ${fmt(ratio, 1)} чел./пункт` },
      { name: "Правило 10 (N ≥ 10 × число пунктов)", pass: N >= 10 * p, detail: `нужно N ≥ ${10 * p}` },
      { name: "Правило значимости (N ≥ p + 51)", pass: N >= p + 51, detail: `нужно N ≥ ${p + 51}` },
      { name: "Правило 200 (устойчивый Scree plot)", pass: N >= 200, detail: N >= 200 ? "выполнено" : `не хватает ${200 - N}` },
    ];
    return { N, p, ratio, minLoading, rules };
  }, [efaN, efaItems]);

  function openInAnalyzer(
    task: WorkbookTask,
    payload: NonNullable<WorkbookTask["analyzerPayload"]>,
    suffix = "",
  ) {
    try {
      sessionStorage.setItem(
        "statlab-loaded-task",
        JSON.stringify({
          title: `${task.title}${suffix}`,
          ...payload,
        }),
      );
    } catch {
      /* ignore restricted storage */
    }
    router.push("/sandbox#analyzer");
  }

  async function copyText(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(message);
    } catch {
      setStatus("Не удалось скопировать автоматически.");
    }
  }

  const flagScore = RED_FLAG_QUIZ.filter((q) => flagPicks[q.id] === q.correctIndex).length;
  const flagAnswered = Object.keys(flagPicks).length;

  const currentNode = MITINA_KEY_NODES[currentNodeId];

  return (
    <section className="kb-shell" aria-labelledby="kb-main-title">
      <div className="kb-hero">
        <div className="sector-eyebrow">
          База знаний · Курсы «Матметоды» и «ОПД» (О. В. Митина) + разборы ВКР и SPSS
        </div>
        <h1 id="kb-main-title">Конспект, задачник с реальными данными и определитель методов</h1>
        <p>
          Единый справочник и тренажёр: теоретическая база по статистике и психометрике, {WORKBOOK_TASKS.length} реальных
          задач из учебного практикума с загрузкой данных прямо в Анализатор, пошаговый определитель методов и
          разбор частых ошибок в дипломах.
        </p>
      </div>

      <div className="kb-tabs" role="tablist" aria-label="Разделы базы знаний">
        {[
          ["theory", `Конспект курса (${THEORY_CARDS.length} тем)`],
          ["tasks", `Задачник с данными (${WORKBOOK_TASKS.length})`],
          ["key", "Определитель методов"],
          ["flags", `Красные флаги ВКР (${flagScore}/${RED_FLAG_QUIZ.length})`],
          ["tools", "Два r (Фишер) и порог ЭФА"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="kb-tab"
            aria-selected={tab === id}
            onClick={() => setTab(id as TabId)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "theory" && (
        <div className="kb-panel">
          <div className="kb-toolbar">
            <label className="kb-search">
              <span className="sr-only">Поиск по конспекту</span>
              <input
                type="search"
                placeholder="Поиск: KMO, Манн—Уитни, α Кронбаха, регрессия…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <div className="kb-pills" role="group" aria-label="Фильтр разделов конспекта">
              {THEORY_MODULES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="analyzer-pill"
                  aria-pressed={moduleFilter === m.id}
                  onClick={() => setModuleFilter(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="kb-cards">
            {filteredTheory.map((card) => (
              <article key={card.id} className="sheet kb-card">
                <span className="sector-eyebrow">{card.badge}</span>
                <h2>{card.title}</h2>
                <p>{card.summary}</p>
                <ul className="kb-points">
                  {card.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
                {card.formula && (
                  <div className="kb-formula">
                    <strong>Формула:</strong> <code>{card.formula}</code>
                  </div>
                )}
                {card.spssPath && (
                  <div className="analyzer-spss">
                    <span>Путь в SPSS:</span> <code>{card.spssPath}</code>
                  </div>
                )}
                {card.template && (
                  <div className="kb-template">
                    <div className="kb-template-head">
                      <strong>Образец формулировки для ВКР / отчёта</strong>
                      <button
                        type="button"
                        className="analyzer-pill"
                        onClick={() => copyText(card.template!, `Шаблон «${card.badge}» скопирован.`)}
                      >
                        Скопировать шаблон
                      </button>
                    </div>
                    <p>{card.template}</p>
                  </div>
                )}
              </article>
            ))}
            {filteredTheory.length === 0 && (
              <div className="sheet">
                <p>По запросу «{query}» ничего не найдено. Попробуйте другой термин или сбросьте фильтр.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "tasks" && (
        <div className="kb-panel">
          <div className="kb-pills" role="group" aria-label="Фильтр задач по методам">
            {TASK_FILTERS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="analyzer-pill"
                aria-pressed={taskFilter === id}
                onClick={() => setTaskFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="kb-cards">
            {filteredTasks.map((task) => {
              const picked = taskAnswers[task.id];
              const isSolved = openSolutions[task.id] || picked !== undefined;
              return (
                <article key={task.id} className="sheet kb-task-card">
                  <div className="kb-task-top">
                    <span className="sector-eyebrow">{task.categoryLabel}</span>
                    <span className="kb-sample-pill">{task.sampleInfo}</span>
                  </div>
                  <h2>{task.title}</h2>
                  <p>{task.condition}</p>
                  <p className="kb-question">
                    <strong>Вопрос:</strong> {task.question}
                  </p>

                  <div className="kb-choice-box">
                    <strong>Шаг 1 · Выберите подходящий метод проверки гипотезы:</strong>
                    <div className="kb-choice-list">
                      {task.methodChoices.map((choice, idx) => {
                        const chosen = picked === idx;
                        const right = picked !== undefined && idx === task.correctChoiceIndex;
                        const wrong = chosen && idx !== task.correctChoiceIndex;
                        return (
                          <button
                            key={choice}
                            type="button"
                            className={`kb-choice ${right ? "is-right" : ""} ${wrong ? "is-wrong" : ""}`}
                            aria-pressed={chosen}
                            onClick={() => {
                              setTaskAnswers((prev) => ({ ...prev, [task.id]: idx }));
                              setOpenSolutions((prev) => ({ ...prev, [task.id]: true }));
                            }}
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="kb-task-actions">
                    <button
                      type="button"
                      className="analyzer-pill"
                      onClick={() =>
                        setOpenSolutions((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                      }
                    >
                      {isSolved ? "Скрыть полный разбор" : "Показать эталонный разбор"}
                    </button>
                    {task.analyzerPayload && (
                      <button
                        type="button"
                        className="primary kb-launch-btn"
                        onClick={() => openInAnalyzer(task, task.analyzerPayload!)}
                      >
                        Открыть реальные данные в Анализаторе →
                      </button>
                    )}
                    {task.altPairedPayload && (
                      <button
                        type="button"
                        className="analyzer-pill"
                        onClick={() =>
                          openInAnalyzer(task, task.altPairedPayload!, " (связанные пары)")
                        }
                      >
                        Открыть те же данные как связанные пары →
                      </button>
                    )}
                  </div>

                  {isSolved && (
                    <div className="kb-solution">
                      <div className="kb-hyp-grid">
                        <div>
                          <strong>H₀:</strong> {task.h0}
                        </div>
                        <div>
                          <strong>H₁:</strong> {task.h1}
                        </div>
                      </div>
                      <ol className="kb-algo">
                        {task.algorithm.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                      <div className="kb-verified">
                        <strong>Посчитано на реальных данных практикума:</strong>
                        <ul>
                          {task.verifiedStats.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="analyzer-spss">
                        <span>Путь в SPSS:</span> <code>{task.spssPath}</code>
                      </div>
                      <div className="kb-template">
                        <div className="kb-template-head">
                          <strong>Эталонный вывод</strong>
                          <button
                            type="button"
                            className="analyzer-pill"
                            onClick={() =>
                              copyText(task.conclusion, `Вывод по Задаче № ${task.number} скопирован.`)
                            }
                          >
                            Скопировать вывод
                          </button>
                        </div>
                        <p>{task.conclusion}</p>
                      </div>
                      <p className="kb-insight">
                        <strong>Методический фокус:</strong> {task.insight}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === "key" && (
        <div className="sheet kb-key">
          <div className="kb-key-head">
            <div>
              <span className="sector-eyebrow">Дихотомический ключ · 66 правил курса МГУ</span>
              <h2>Интерактивный определитель статистического метода</h2>
              <p>
                Ответьте на 2–5 вопросов о структуре данных и шкалах — получите точный критерий,
                непараметрический аналог, путь в SPSS и методические оговорки.
              </p>
            </div>
            {(trail.length > 0 || keyResult) && (
              <button
                type="button"
                className="analyzer-pill"
                onClick={() => {
                  setTrail([]);
                  setCurrentNodeId("root");
                  setKeyResult(null);
                }}
              >
                Начать заново
              </button>
            )}
          </div>

          {trail.length > 0 && (
            <ol className="kb-trail" aria-label="Пройденные шаги определителя">
              {trail.map((step, i) => (
                <li key={`${step.nodeId}-${i}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setTrail((prev) => prev.slice(0, i));
                      setCurrentNodeId(step.nodeId);
                      setKeyResult(null);
                    }}
                  >
                    {i + 1}. {step.choice}
                  </button>
                </li>
              ))}
            </ol>
          )}

          {!keyResult && currentNode && (
            <div className="kb-node">
              <h3>{currentNode.prompt}</h3>
              {currentNode.hint && <p>{currentNode.hint}</p>}
              <div className="kb-node-options">
                {currentNode.options.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    className="kb-node-btn"
                    onClick={() => {
                      setTrail((prev) => [...prev, { nodeId: currentNode.id, choice: opt.label }]);
                      if (opt.result) {
                        setKeyResult(opt.result);
                      } else if (opt.nextId) {
                        setCurrentNodeId(opt.nextId);
                      }
                    }}
                  >
                    <strong>{opt.label}</strong>
                    <span>{opt.detail}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {keyResult && (
            <div className="kb-key-result" aria-live="polite">
              <span className="sector-eyebrow">Рекомендованный метод</span>
              <h3>{keyResult.primary}</h3>
              {keyResult.alternative && (
                <p>
                  <strong>Альтернатива / дублирующий критерий:</strong> {keyResult.alternative}
                </p>
              )}
              <div className="analyzer-spss">
                <span>Путь в SPSS:</span> <code>{keyResult.spss}</code>
              </div>
              <p className="kb-insight">
                <strong>Методическое примечание:</strong> {keyResult.caution}
              </p>
              <div className="kb-task-actions">
                <button
                  type="button"
                  className="primary kb-launch-btn"
                  onClick={() => {
                    setTrail([]);
                    setCurrentNodeId("root");
                    setKeyResult(null);
                  }}
                >
                  Проверить другую задачу
                </button>
                <a className="analyzer-pill" href="/sandbox#analyzer">
                  Перейти в Анализатор данных ↗
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "flags" && (
        <div className="kb-panel">
          <div className="sheet kb-flags-summary">
            <div>
              <span className="sector-eyebrow">Тренажёр рецензента · Ошибки в дипломах</span>
              <h2>Найдите «красный флаг» в статистическом отчёте ({flagScore} из {RED_FLAG_QUIZ.length})</h2>
              <p>
                Восемь реальных ошибок из студенческих курсовых и ВКР (по чек-листам разбора SPSS и курсу ОПД).
                Выберите точную причину ошибки, чтобы увидеть исправленный вариант текста.
              </p>
            </div>
            {flagAnswered > 0 && (
              <button
                type="button"
                className="analyzer-pill"
                onClick={() => setFlagPicks({})}
              >
                Сбросить ответы
              </button>
            )}
          </div>

          <div className="kb-cards">
            {RED_FLAG_QUIZ.map((item, qIdx) => {
              const picked = flagPicks[item.id];
              return (
                <article key={item.id} className="sheet kb-card">
                  <span className="sector-eyebrow">
                    Кейс 0{qIdx + 1} · {item.topic}
                  </span>
                  <blockquote className="kb-bad-quote">{item.badQuote}</blockquote>
                  <div className="kb-choice-list">
                    {item.options.map((opt, idx) => {
                      const chosen = picked === idx;
                      const right = picked !== undefined && idx === item.correctIndex;
                      const wrong = chosen && idx !== item.correctIndex;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`kb-choice ${right ? "is-right" : ""} ${wrong ? "is-wrong" : ""}`}
                          aria-pressed={chosen}
                          onClick={() => setFlagPicks((prev) => ({ ...prev, [item.id]: idx }))}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== undefined && (
                    <div className="kb-solution">
                      <p>
                        <strong>Разбор:</strong> {item.explanation}
                      </p>
                      <div className="kb-template">
                        <strong>Как написать корректно:</strong>
                        <p>{item.fixedQuote}</p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === "tools" && (
        <div className="kb-tools-grid">
          <section className="sheet kb-card" aria-labelledby="fisher-r-title">
            <span className="sector-eyebrow">Алгоритм из курса · z-преобразование Фишера</span>
            <h2 id="fisher-r-title">Сравнение двух коэффициентов корреляции (r₁ vs r₂)</h2>
            <p>
              Проверяет, достоверно ли одна корреляция сильнее другой в двух независимых выборках (например, у
              мужчин и женщин или до и после адаптации шкалы).
            </p>
            <div className="kb-calc-grid">
              <label>
                r₁ (от −0,99 до 0,99)
                <input
                  type="number"
                  step={0.01}
                  min={-0.99}
                  max={0.99}
                  value={r1}
                  onChange={(e) => setR1(Number(e.target.value) || 0)}
                />
              </label>
              <label>
                N₁ (пар в 1-й выборке)
                <input
                  type="number"
                  min={5}
                  max={5000}
                  value={n1}
                  onChange={(e) => setN1(Number(e.target.value) || 5)}
                />
              </label>
              <label>
                r₂ (от −0,99 до 0,99)
                <input
                  type="number"
                  step={0.01}
                  min={-0.99}
                  max={0.99}
                  value={r2}
                  onChange={(e) => setR2(Number(e.target.value) || 0)}
                />
              </label>
              <label>
                N₂ (пар во 2-й выборке)
                <input
                  type="number"
                  min={5}
                  max={5000}
                  value={n2}
                  onChange={(e) => setN2(Number(e.target.value) || 5)}
                />
              </label>
            </div>
            <ul className="analyzer-metrics">
              <li>
                z-преобразование Фишера: z₁ = <strong>{fmt(fisherComparison.z1, 3)}</strong> · z₂ ={" "}
                <strong>{fmt(fisherComparison.z2, 3)}</strong>
              </li>
              <li>
                Точный критерий (1/(N−3)): z = <strong>{fmt(fisherComparison.zExact, 2)}</strong> ·{" "}
                <strong>
                  p = {fisherComparison.pExact < 0.001 ? "< 0,001" : fmt(fisherComparison.pExact, 3)}
                </strong>
              </li>
              <li>
                Учебная аппроксимация Excel (1/N, df = {fisherComparison.df}): t ≈{" "}
                <strong>{fmt(fisherComparison.zHandout, 2)}</strong> (p ≈{" "}
                {fisherComparison.pHandout < 0.001 ? "< 0,001" : fmt(fisherComparison.pHandout, 3)})
              </li>
            </ul>
            <div className="analyzer-spss">
              <span>Формула Excel:</span> <code>{fisherComparison.excelFormula}</code>
            </div>
            <div className="kb-template">
              <div className="kb-template-head">
                <strong>Готовый вывод</strong>
                <button
                  type="button"
                  className="analyzer-pill"
                  onClick={() => copyText(fisherComparison.verdict, "Вывод по сравнению корреляций скопирован.")}
                >
                  Скопировать
                </button>
              </div>
              <p>{fisherComparison.verdict}</p>
            </div>
          </section>

          <section className="sheet kb-card" aria-labelledby="efa-calc-title">
            <span className="sector-eyebrow">Специальные вопросы ЭФА · О. В. Митина</span>
            <h2 id="efa-calc-title">Пригодность выборки и порог нагрузок для факторного анализа</h2>
            <p>
              Проверьте вашу выборку по ключевым правилам факторного анализа и рассчитайте минимальную значимую
              факторную нагрузку (5,152 / √(N − 2)).
            </p>
            <div className="kb-calc-grid">
              <label>
                Объём выборки (N)
                <input
                  type="number"
                  min={20}
                  max={5000}
                  value={efaN}
                  onChange={(e) => setEfaN(Number(e.target.value) || 20)}
                />
              </label>
              <label>
                Число пунктов / переменных (p)
                <input
                  type="number"
                  min={3}
                  max={200}
                  value={efaItems}
                  onChange={(e) => setEfaItems(Number(e.target.value) || 3)}
                />
              </label>
            </div>
            <div className="kb-efa-highlight">
              <div>
                <span>Порог значимой факторной нагрузки</span>
                <strong>|λ| ≥ {fmt(efaCheck.minLoading, 3)}</strong>
              </div>
              <div>
                <span>Отношение ИКП (N / p)</span>
                <strong>{fmt(efaCheck.ratio, 1)} : 1</strong>
              </div>
            </div>
            <ul className="kb-rules-list">
              {efaCheck.rules.map((rule) => (
                <li key={rule.name} className={rule.pass ? "is-ok" : "is-warn"}>
                  <strong>{rule.pass ? "✓" : "!"} {rule.name}</strong>
                  <span>{rule.detail}</span>
                </li>
              ))}
            </ul>
            <p>
              Ориентиры качества матрицы в SPSS: KMO ≥ 0,60 (лучше ≥ 0,80), тест Бартлетта p &lt; 0,05,
              детерминант &gt; 0,00001; при корреляции факторов ≤ 0,30 в Direct Oblimin допустим переход к
              Varimax.
            </p>
          </section>
        </div>
      )}

      <p role="status" aria-live="polite" className="analyzer-status">
        {status}
      </p>
    </section>
  );
}
