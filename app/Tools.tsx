"use client";

import { useState } from "react";
import { lessons, methods } from "./course";
import { Hypothesis, Switch, StatTerm } from "./Shared";
import DecisionTrace, { type PickedTest } from "./DecisionTrace";
import CopyButton from "./CopyButton";

const presets = [
  ["Две группы", 0, 0, 0, 0],
  ["До и после", 0, 1, 0, 0],
  ["Связь рангов", 1, 0, 1, 0],
  ["Таблица 2 × 2", 2, 0, 2, 1],
] as const;

function choose(
  q: number,
  d: number,
  s: number,
  a: number,
): [PickedTest, string] {
  if (q === 2 || s === 2) {
    if (q === 0 && d === 1)
      return [
        "mcnemar",
        "При малом числе несовпадающих пар используйте точную биномиальную версию.",
      ];
    return a && d === 0
      ? ["fisher", "Для крупных ожидаемых частот применим χ²."]
      : [
          "chi",
          "При малых ожидаемых частотах используйте точный тест или Монте-Карло.",
        ];
  }
  if (q === 1)
    return s || a
      ? [
          "spearman",
          "Для линейной связи количественных признаков без влиятельных выбросов подойдёт Пирсон.",
        ]
      : ["pearson", "Для монотонной нелинейной связи рассмотрите Спирмена."];
  if (a === 2 && !s) {
    if (d === 1)
      return [
        "signs",
        "При асимметрии разностей сравните направления изменений. Нулевые разности исключаются.",
      ];
    return [
      d === 2 ? "kruskal" : "mann",
      "Ранговый критерий отвечает на вопрос о распределениях. Если важна именно разность средних, рассмотрите доверительный интервал на основе бутстрэпа.",
    ];
  }
  if (d === 2 && s)
    return [
      "kruskal",
      "Для парных сравнений рассмотрите метод Данна с поправкой Холма.",
    ];
  if (d === 2)
    return a
      ? ["welchF", "Для пар используйте Games–Howell."]
      : ["anova", "При разных дисперсиях рассмотрите ANOVA Уэлча."];
  if (d === 1 && s)
    return [
      "signs",
      "Если модули разностей осмысленны и распределение симметрично, рассмотрите Уилкоксона.",
    ];
  if (d === 1)
    return a
      ? ["wilcoxon", "При асимметричных разностях рассмотрите тест знаков."]
      : [
          "paired",
          "При симметричных разностях с выбросами рассмотрите Уилкоксона.",
        ];
  if (s)
    return [
      "mann",
      "При большом числе совпадающих рангов рассмотрите перестановочный тест.",
    ];
  return a
    ? [
        "welch",
        "При выраженных выбросах проверьте устойчивость результата бутстрэпом.",
      ]
    : ["student", "Если равенство дисперсий сомнительно, используйте Уэлча."];
}
export function Picker() {
  const [[q, d, s, a], set] = useState<number[]>([0, 0, 0, 0]);
  const [key, backup] = choose(q, d, s, a);
  const target = lessons.find((l) => l.keys.includes(key))!;
  const questions = [
    ["Вопрос", "Сравнить", "Связь", "Частоты"],
    [
      "Группы / замеры",
      ...(q === 1
        ? ["Две переменные"]
        : q === 2
          ? ["2 × 2", "Большая таблица"]
          : ["Две группы", "Парные", "3+ независимых"]),
    ],
    [
      "Шкала",
      ...(q === 2
        ? ["Категории"]
        : ["Числовая", "Порядковая", ...(q === 0 ? ["Категории"] : [])]),
    ],
    [
      "Предпосылки",
      ...(s === 2 || q === 2
        ? q === 0 && d === 1
          ? ["Бинарные ответы"]
          : ["Частоты достаточны", "Редкие ячейки"]
        : s === 1 && q === 0
          ? ["Можно упорядочить"]
          : q === 1
            ? ["Линейность", "Монотонная кривая"]
            : d === 1
              ? [
                  "Разности нормальны",
                  "Симметрия с выбросами",
                  "Асимметрия разностей",
                ]
              : [
                  "Сходные дисперсии",
                  "Разный разброс",
                  "Выраженная асимметрия · сравнить ранги",
                ]),
    ],
  ];
  return (
    <>
      <div className="sector-eyebrow">Перед анализом</div>
      <h1>Подбор критерия за 4 шага</h1>
      <p className="sector-intro">
        Начните с исследовательского вопроса. Затем уточните, что измеряли и
        какие наблюдения связаны между собой.
      </p>
      <div className="actions">
        {presets.map(([label, ...values]) => (
          <button key={label} onClick={() => set(values)}>
            {label}
          </button>
        ))}
      </div>
      <div className="sheet steps">
        {questions.map(([title, ...items], i) => (
          <div key={title}>
            <b>
              {i + 1}　{title}
            </b>
            <Switch
              label={title}
              items={items}
              value={i === 2 && q === 2 ? 0 : [q, d, s, a][i]}
              change={(v) => {
                const next = [q, d, s, a];
                next[i] = v;
                if (i === 1 || i === 2) next[3] = 0;
                if (i === 0) set([v, 0, v === 2 ? 2 : 0, 0]);
                else set(next);
              }}
            />
          </div>
        ))}
      </div>
      <section aria-live="polite">
        <h2>{methods[key].name}</h2>
        <p>{backup}</p>
        <DecisionTrace
          code={key}
          scale={questions[2][q === 2 ? 1 : s + 1]}
          design={questions[1][d + 1]}
          assumption={questions[3][a + 1]}
        />
        <Hypothesis code={key} />
        <div className="actions">
          <a href={target.href} className="primary">
            Открыть урок {target.id} →
          </a>
          <a href={target.route === "sandbox" ? target.href : "/sandbox"}>
            Попробовать визуально в песочнице →
          </a>
        </div>
      </section>
    </>
  );
}

const cases = [
  [
    "В таблице Sig. = 0,000. Вероятность ошибки равна нулю.",
    "Округление скрывает малое значение. Пишите p < 0,001.",
  ],
  [
    "При p = 0,21 различий не найдено. Следовательно, группы эквивалентны.",
    "Для эквивалентности нужны заданные границы и отдельная проверка.",
  ],
  [
    "SEM = 0,3. Значит, отдельные участники почти одинаковы.",
    "SEM характеризует точность среднего. Разброс людей описывает SD.",
  ],
  [
    "Критерий Ливиня дал p = 0,01. Следовательно, средние различаются.",
    "Ливинь проверяет дисперсии. Средние можно сравнить тестом Уэлча.",
  ],
];
function Trainer() {
  const [i, set] = useState(0);
  return (
    <div className="sheet">
      <h2>Найди ошибку в выводе статьи</h2>
      <Switch
        label="Задача"
        items={cases.map((_, n) => "Задача " + (n + 1))}
        value={i}
        change={set}
      />
      <p>{cases[i][0]}</p>
      <details key={i}>
        <summary>Проверить ответ</summary>
        {cases[i][1]}
      </details>
      <StatTerm
        term={
          ["p-value", "Доверительный интервал", "SEM", "Критерий Ливиня"][i]
        }
      />
    </div>
  );
}
const templates = [
  ["t", "d", "68", "2,42", "0,018", "0,60", "70"],
  ["r", "r", "70", "−0,54", "< 0,001", "−0,54", "72"],
  ["F", "η²", "2, 87", "5,84", "0,004", "0,118", "90"],
];
function Builder() {
  const [lang, language] = useState(0);
  const [style, format] = useState(0);
  const [idx, select] = useState(0);
  const [values, edit] = useState(templates[0].slice(2));
  const [df, stat, p, effect, n] = values.map((v) => v.trim());
  const [test, size] = templates[idx];
  const decimal = (v: string) => v.replace("−", "-").replace(",", ".");
  const num = (v: string) =>
    lang || !style ? decimal(v) : v.replace(".", ",");
  const input = p.replace(/^p\s*=?\s*/i, "");
  const raw = input.replace(/^<\s*/, "");
  const zero = Number(decimal(raw)) === 0;
  const valid =
    /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(raw) &&
    Number(decimal(raw)) >= 0 &&
    Number(decimal(raw)) <= 1;
  const small = valid && Number(decimal(raw)) < 0.001;
  const probability = style ? num(raw) : num(raw).replace(/^0\./, ".");
  const pText = !valid
    ? "p = …"
    : small
      ? "p < " + (style ? num("0.001") : ".001")
      : "p " + (input.startsWith("<") ? "< " : "= ") + probability;
  const nValid = Number.isInteger(+n) && +n > 0;
  const bounded = idx === 1 ? stat : effect;
  const validEffect =
    !!bounded &&
    Number.isFinite(+decimal(bounded)) &&
    (idx === 0 || Math.abs(+decimal(bounded)) <= 1) &&
    (idx !== 2 || +decimal(bounded) >= 0);
  const validStat =
    !!stat &&
    Number.isFinite(+decimal(stat)) &&
    (idx !== 2 || +decimal(stat) >= 0);
  const ready = nValid && validEffect && validStat && valid && df !== "";
  const sig =
    Number(decimal(raw)) < 0.05 ||
    (input.startsWith("<") && Number(decimal(raw)) === 0.05);
  const uncertain = input.startsWith("<") && !sig;
  const conclusion = lang
    ? [
        "The group means differed significantly.",
        "The linear correlation was statistically significant.",
        "The means differed significantly across groups.",
      ][idx]
    : [
        "Средние значения двух групп статистически значимо различались.",
        "Линейная корреляция статистически значима.",
        "Различия между средними групп статистически значимы.",
      ][idx];
  const interpretation = uncertain
    ? ""
    : sig
      ? conclusion
      : lang
        ? "The result was not statistically significant at α = .05."
        : "При α = 0,05 недостаточно оснований отвергнуть H₀.";
  const title = (
    lang
      ? ["Independent samples t test", "Pearson correlation", "One-way ANOVA"]
      : [
          "Сравнение двух независимых групп",
          "Корреляция Пирсона",
          "Однофакторный дисперсионный анализ",
        ]
  )[idx];
  const report =
    title +
    " (N = " +
    (n || "…") +
    ")" +
    (style ? " — " : ": ") +
    [
      test + "(" + df + ") = " + num(stat),
      pText,
      ...(idx === 1 ? [] : [size + " = " + num(effect || "…")]),
    ].join(style ? "; " : ", ") +
    "." +
    (ready && interpretation ? " " + interpretation : "");
  return (
    <div className="sheet">
      <div className="pair">
        <Switch
          label="Язык"
          items={["RU", "EN"]}
          value={lang}
          change={language}
        />
        <Switch
          label="Оформление"
          items={["APA 7", "ГОСТ"]}
          value={style}
          change={format}
        />
      </div>
      <Switch
        label="Критерий"
        items={["Независимый t", "Пирсон", "ANOVA"]}
        value={idx}
        change={(v) => {
          select(v);
          edit(templates[v].slice(2));
        }}
      />
      <div className="fields">
        {["df", test, "p", size, "N"].map((label, i) =>
          idx === 1 && i === 3 ? null : (
            <label key={i}>
              {label}
              <input
                value={values[i]}
                onChange={(e) =>
                  edit(values.map((v, j) => (j === i ? e.target.value : v)))
                }
              />
            </label>
          ),
        )}
      </div>
      <div role="status">
        {zero && raw && (
          <p>p = 0,000 — округление. В тексте исправлено на p &lt; 0,001.</p>
        )}
        {!valid && <p>Укажите p от 0 до 1.</p>}
        {!nValid && <p>Укажите объём выборки N.</p>}
        {!validEffect && <p>Добавьте корректный размер эффекта.</p>}
      </div>
      {(!df || !validStat) && (
        <p role="alert">Укажите степени свободы и значение статистики.</p>
      )}
      <blockquote>{report}</blockquote>
      {ready && <CopyButton text={report} label="Копировать абзац" />}
      <p>
        Начальные числа учебные. Для интерпретации принят уровень α = 0,05.
        Уточните направление разницы, добавьте доверительный интервал и сверьте
        оформление с требованиями кафедры.
      </p>
    </div>
  );
}
export function Practice() {
  const [tab, set] = useState(0);
  return (
    <>
      <div className="sector-eyebrow">После анализа</div>
      <h1>Практикум</h1>
      <p className="sector-intro">
        Составьте вывод по результатам анализа и проверьте, какие утверждения
        подтверждают данные.
      </p>
      <Switch
        label="Практикум"
        items={["Собери абзац в диплом", "Мини-тренажёр"]}
        value={tab}
        change={set}
      />
      <div hidden={tab !== 0}>
        <Builder />
      </div>
      {tab === 1 && <Trainer />}
    </>
  );
}
