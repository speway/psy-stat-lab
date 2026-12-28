"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DrawPath, Readout, glide } from "./Motion";
import type { Section } from "./navigation";
import { lessons, levels, methods } from "./course";
import {
  Explain,
  Meter,
  StatTerm,
  Switch,
  Hypothesis,
  useProgress,
  update,
} from "./Shared";
import { computeSampleStats, fmt } from "./stat-calc";
import HypothesisTheater from "./HypothesisTheater";
import DataAnalyzer from "./DataAnalyzer";
import EffectChiLab from "./EffectChiLab";
import KnowledgeBase from "./KnowledgeBase";
import StatSandbox from "./StatSandbox";
import AdvancedLabs from "./AdvancedLabs";
import ResearchWorkbench from "./ResearchWorkbench";
import SPSSGuides from "./SPSSGuides";
import { Picker, Practice } from "./Tools";

function distribution(outlier: number) {
  const times = [310, 330, 345, 350, 355, 380, 390, 410, outlier];
  const stats = computeSampleStats(times);
  const line = Array.from({ length: 221 }, (_, i) => {
    const y = times.reduce(
      (sum, t) => sum + Math.exp(-0.5 * ((i * 4 + 180 - t) / 38) ** 2),
      0,
    );
    return (i ? "L" : "M") + 2.2 * i + " " + (144 - y * 19).toFixed(2);
  }).join(" ");
  return { times, stats, line };
}

const pos = (t: number) => (t - 180) * 0.55;

function GifDownload() {
  const [status, setStatus] = useState<"ready" | "saving" | "error">("ready");
  async function download() {
    setStatus("saving");
    try {
      const encoder = await import("gifenc");
      const { GIFEncoder, quantize, applyPalette } =
        "default" in encoder && typeof encoder.GIFEncoder !== "function"
          ? (encoder.default as typeof encoder)
          : encoder;
      const gif = GIFEncoder();
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 540;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.scale(2, 2);
      ctx.translate(25, 60);
      for (let frame = 0; frame < 20; frame++) {
        const outlier = Math.round(
          705 - 295 * Math.cos((Math.PI * frame) / 10),
        );
        const { times, stats, line } = distribution(outlier);
        ctx.fillStyle = "white";
        ctx.fillRect(-25, -60, 540, 270);
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 18px Arial";
        ctx.fillText(
          "Время реакции · последний ответ " + outlier + " мс",
          0,
          -24,
        );
        ctx.fillStyle = "#edf2ff";
        ctx.fill(new Path2D(line + " V144 H0Z"));
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#1d4ed8";
        ctx.stroke(new Path2D(line));
        [stats.mean, stats.median].forEach((value, i) => {
          ctx.fillStyle = ctx.strokeStyle = i ? "#047857" : "#1d4ed8";
          ctx.setLineDash(i ? [5, 3] : []);
          ctx.stroke(new Path2D("M" + pos(value) + " 10V146"));
          ctx.fillText((i ? "Me = " : "M = ") + fmt(value, 1), i * 160, 191);
        });
        ctx.setLineDash([]);
        ctx.fillStyle = "#0f172a";
        ctx.fillText("SD = " + fmt(stats.sd, 1), 320, 191);
        times.forEach((time, i) => {
          ctx.fillStyle = i === 8 ? "#be123c" : "#475569";
          ctx.beginPath();
          ctx.arc(pos(time), 156, i === 8 ? 4 : 2, 0, Math.PI * 2);
          ctx.fill();
        });
        const { width, height } = canvas;
        const { data } = ctx.getImageData(0, 0, width, height);
        const palette = quantize(data, 128);
        gif.writeFrame(applyPalette(data, palette), width, height, {
          palette,
          delay: 120,
        });
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
      }
      gif.finish();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([new Uint8Array(gif.bytes())], { type: "image/gif" }),
      );
      link.download = "reaction-time.gif";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }
  return (
    <button type="button" disabled={status === "saving"} onClick={download}>
      {status === "saving"
        ? "Создаём GIF…"
        : status === "error"
          ? "Ошибка GIF · Повторить"
          : "Скачать график (GIF)"}
    </button>
  );
}

function Curve({ compact = false }) {
  const [outlier, set] = useState(850);
  const { times, stats, line } = distribution(outlier);
  return (
    <div className="sheet curve">
      <div className="sector-eyebrow">Эксперимент · 9 ответов</div>
      <h2>Почему среднее врёт при выбросах?</h2>
      <svg
        viewBox="0 0 490 168"
        role="img"
        aria-label="Распределение времени реакции в миллисекундах"
      >
        <path d="M0 44H490M0 94H490M0 144H490" stroke="var(--border)" />
        <path d={line + " V144 H0Z"} fill="var(--soft)" />
        <DrawPath
          d={line}
          stroke="var(--accent)"
          fill="none"
          strokeWidth="2.5"
        />
        {[stats.mean, stats.median].map((t, i) => (
          <path
            key={i}
            d={"M" + pos(t) + " 10V146"}
            stroke={i ? "var(--signal)" : "var(--accent)"}
            strokeDasharray={i ? "5 3" : undefined}
            strokeWidth="2"
          />
        ))}
        {times.map((t, i) => (
          <circle
            key={i}
            cx={pos(t)}
            cy={156}
            r="4"
            fill={i === 8 ? "var(--trap)" : "var(--muted)"}
          />
        ))}
      </svg>
      <div className="pair">
        <b>
          Среднее <Readout value={stats.mean} digits={0} />
        </b>
        <b>
          Медиана <Readout value={stats.median} digits={0} />
        </b>
      </div>
      <label>
        Последний ответ <output>{outlier} мс</output>
        <input
          type="range"
          min="410"
          max="1000"
          value={outlier}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      {compact && (
        <b>
          SD <Readout value={stats.sd} /> мс
        </b>
      )}
      <GifDownload />
      {!compact && (
        <p>
          <StatTerm term="SD" /> <Readout value={stats.sd} /> мс ·{" "}
          <StatTerm term="IQR" /> {fmt(stats.iqr)} мс. Задержка меняет среднее и
          SD, а центральная половина ряда остаётся на месте.
        </p>
      )}
    </div>
  );
}
function Home() {
  const { last, done } = useProgress();
  return (
    <>
      <section className="welcome">
        <div>
          <div className="sector-eyebrow">Статистика для психологов</div>
          <h1>
            От вопроса
            <br />к выводу
          </h1>
          <p>
            Разберитесь, как выбрать критерий, прочитать таблицу SPSS и
            объяснить результат в дипломе.
          </p>
          <div className="actions">
            <a className="primary" href={(last || lessons[0]).href}>
              {last
                ? "Продолжить урок: " + last.title
                : "Начать курс с нуля · Уровень 1"}
            </a>
            <a href="/methods">Быстрый подбор критерия</a>
          </div>
          <a className="theater-link" href="/sandbox#theater">
            Кинотеатр гипотез · Как объём выборки меняет мощность теста →
          </a>
        </div>
        <Curve compact />
      </section>
      <div className="pair">
        <h2>Карта курса</h2>
        <Meter />
      </div>
      <nav className="road">
        {levels.map((level, i) => {
          const group = lessons.filter((l) => +l.id[0] === i + 1);
          return (
            <a className="sheet" key={level} href={group[0].href}>
              <span className="sector-eyebrow">
                Уровень {i + 1}　·　
                {group.filter((l) => done.includes(l.id)).length} /{" "}
                {group.length}
              </span>
              <h3>{level}</h3>
              <span>{group[0].title} ↗</span>
            </a>
          );
        })}
      </nav>
      <div className="sheet actions">
        <h3>Инструменты для курсовой и SPSS</h3>
        <a href="/library">База знаний: конспект, задачник с данными и определитель ↗</a>
        <a href="/sandbox#analyzer">Анализатор своих данных CSV / Excel ↗</a>
        <a href="/sandbox#effects">Калькулятор χ² (2×2) и переводчик эффектов ↗</a>
        <a href="/guides">Прочитать таблицу SPSS ↗</a>
        <a href="/practice">Собрать абзац в диплом ↗</a>
      </div>
    </>
  );
}
function Basics({ id }: { id: string }) {
  const [index, set] = useState(0);
  const [count, setCount] = useState(5);
  if (id === "1.2") return <Curve />;
  if (id === "1.1")
    return (
      <div className="sheet">
        <Switch
          label="Что измеряем"
          items={["Формат", "Оценка", "Температура", "Время"]}
          value={index}
          change={set}
        />
        <h3>
          {["Номинативная", "Порядковая", "Интервальная", "Отношений"][index]}{" "}
          шкала
        </h3>
        <p>
          {
            [
              "Очно и онлайн нельзя упорядочить. Сравнивайте частоты через χ² или точный тест Фишера.",
              "От «плохо» до «отлично» есть порядок, но шаги могут различаться. Для связи используйте ранги Спирмена.",
              "Разница в градусах Цельсия имеет смысл, ноль условен. Для независимых средних рассмотрите Уэлча.",
              "400 мс вдвое дольше 200 мс. Сравнивая средние, проверьте длинный правый хвост.",
            ][index]
          }
        </p>
      </div>
    );
  const risk = 1 - 0.95 ** count;
  return (
    <div className="sheet">
      <h3>Сколько шансов получить p &lt; 0,05 случайно?</h3>
      <label>
        Независимых проверок при верных H₀　{count}
        <input
          type="range"
          min="1"
          max="30"
          value={count}
          onChange={(e) => setCount(+e.target.value)}
        />
      </label>
      <svg viewBox="0 0 500 36" aria-hidden>
        <rect width="500" height="28" fill="var(--soft)" />
        <rect width={500 * risk} height="28" fill="var(--trap)" />
      </svg>
      <p>
        Риск хотя бы одного ложного открытия — {fmt(100 * risk, 1)}%. Это пример
        p-hacking при выборе лучшего результата. Повторные просмотры одной
        выборки зависимы, поэтому для них цифры иные.
      </p>
      <p>
        Нормальная кривая симметрична. Длинный хвост времени реакции виден на{" "}
        <a href="/basics?lesson=1.2">графике предыдущего урока</a>.
      </p>
    </div>
  );
}

function Lab({ id, index }: { id: string; index: number }) {
  const [panel, setPanel] = useState(0);
  switch (id) {
    case "2.1":
      return (
        <>
          <Switch
            label="Эксперимент"
            items={["Сравнение", "Мощность и эффект"]}
            value={panel}
            change={setPanel}
          />
          <StatSandbox
            embedded
            key={panel}
            initialTab={panel ? "power" : "dual"}
          />
        </>
      );
    case "2.2":
      return <StatSandbox embedded initialTab="paired" />;
    case "2.3":
      return <StatSandbox embedded initialTab="correlation" />;
    case "2.4":
      return <ResearchWorkbench section="frequency" />;
    case "3.1":
      return <AdvancedLabs section="models" />;
    case "3.2":
      return <ResearchWorkbench section="models" />;
    case "3.3":
      return <ResearchWorkbench section="regression" />;
    case "3.4":
      return (
        <>
          <Switch
            label="Работа со шкалой"
            items={["Ключ и пункты", "Длина шкалы"]}
            value={panel}
            change={setPanel}
          />
          {panel ? (
            <StatSandbox embedded initialTab="psychometrics" />
          ) : (
            <ResearchWorkbench section="psychometrics" />
          )}
        </>
      );
    case "3.5":
      return <AdvancedLabs section="psychometrics" />;
    case "4.1":
      return <AdvancedLabs section="multivariate" />;
    case "4.2":
      return index === 0 ? (
        <AdvancedLabs section="cluster" />
      ) : (
        <ResearchWorkbench section={index === 1 ? "multivariate" : "fechner"} />
      );
    default:
      return <Basics id={id} />;
  }
}
const paths: Partial<Record<import("./course").Key, string>> = {
  wilcoxon: "R → wilcox.test(before, after, paired = TRUE)",
  signs: "R → binom.test(sum(after > before), sum(after != before))",
  mcnemar: "R → mcnemar.test(table(before, after))",
  spearman: 'R → cor.test(x, y, method = "spearman")',
  fisher: "R → fisher.test(table(group, choice))",
  kruskal: "R → kruskal.test(score ~ group)",
  welchF: "R → oneway.test(score ~ group, var.equal = FALSE)",
  cluster: "R → kmeans(scale(x), centers = 3, nstart = 25)",
  mds: "R → cmdscale(dist(x), k = 2)",
  fechner: "R → lm(S ~ log(I))",
};
function Topic({ lesson: l }: { lesson: (typeof lessons)[number] }) {
  const [index, set] = useState(0);
  const [error, fail] = useState(false);
  const { done } = useProgress();
  const n = lessons.indexOf(l);
  const checked = done.includes(l.id);
  const code = l.keys[index];
  useEffect(() => {
    update(l.id);
  }, [l.id]);
  return (
    <>
      <div className="lesson">
        <div className="sector-eyebrow">Урок {l.id} · Простыми словами</div>
        <h1>{l.title}</h1>
        <p>
          <Explain text={l.intro} />
        </p>
        <div className="terms">
          {l.terms.map((term) => (
            <StatTerm term={term} key={term} />
          ))}
        </div>
        <h2>Гипотезы · {methods[code].name}</h2>
        {l.keys.length > 1 && (
          <Switch
            items={l.keys.map((k) => methods[k].name)}
            label="Метод"
            value={index}
            change={set}
          />
        )}
        <Hypothesis code={code} />
      </div>
      <div className="lab">
        <Lab id={l.id} index={index} />
      </div>
      <section className="sheet exit">
        <h2>Выход в практику</h2>
        {paths[code] ? (
          <p>{paths[code]}</p>
        ) : l.guide.includes("→") ? (
          <p>{l.guide}</p>
        ) : (
          <a href={"/guides#" + (code === "mann" ? "mann-whitney" : l.guide)}>
            Открыть разбор в SPSS, jamovi, R или Python ↗
          </a>
        )}
        <p>
          <b>APA 7</b>　{methods[code].apa}
        </p>
        <details>
          <summary>Проверь понимание · {l.check}</summary>
          <Explain text={l.answer} />
        </details>
      </section>
      <nav className="actions">
        <a href={lessons[n - 1]?.href || "/"}>
          {n ? "← Предыдущий урок" : "← Карта курса"}
        </a>
        <button
          className="primary"
          aria-pressed={checked}
          onClick={() => fail(!update(l.id, true))}
        >
          {checked ? "✓ Пройдено · отменить" : "Отметить пройденным"}
        </button>
        <a href={lessons[n + 1]?.href || "/"}>
          {lessons[n + 1] ? "Следующий урок →" : "Карта курса →"}
        </a>
      </nav>
      {error && <p role="alert">Браузер запретил сохранение прогресса.</p>}
    </>
  );
}
function subscribe(fn: () => void) {
  window.addEventListener("popstate", fn);
  return () => window.removeEventListener("popstate", fn);
}
const courseIntros: Partial<Record<Section, string>> = {
  basics: "Начнём с наблюдений. Что меняется в описании группы, если один ответ сильно отличается от остальных?",
  sandbox: "Измените параметры выборки и проследите, как меняется вывод о различиях между группами.",
  models: "Какая часть разброса оценок объясняется признаками, которые мы включили в модель?",
  psychometrics: "Рассмотрим, как ответы на отдельные вопросы складываются в шкалу и что говорит о ней согласованность пунктов.",
  multivariate: "Сопоставим несколько признаков одновременно, чтобы увидеть сходство наблюдений и структуру связей.",
};
function Course({
  view,
  initialLesson,
}: {
  view: Section;
  initialLesson?: string;
}) {
  const group = lessons.filter((l) => l.route === view);
  const id = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(location.search).get("lesson"),
    () => initialLesson ?? null,
  );
  const current = group.find((l) => l.id === id) || group[0];
  return (
    <>
      <div className="sector-eyebrow">
        Уровень {current.id[0]} · {levels[+current.id[0] - 1]}
      </div>
      <p className="sector-intro">{courseIntros[view]}</p>
      <Switch
        label="Урок"
        items={group.map((l) => l.title)}
        value={group.indexOf(current)}
        change={(i) => {
          history.pushState(null, "", group[i].href);
          window.dispatchEvent(new Event("popstate"));
        }}
      />
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div key={current.id} {...glide}>
          <Topic lesson={current} />
        </motion.div>
      </AnimatePresence>
    </>
  );
}
export default function StatLab({
  view = "home",
  initialLesson,
}: {
  view?: Section | "home";
  initialLesson?: string;
}) {
  return (
    <main id="main-content" tabIndex={-1} className="studio">
      {view === "home" ? (
        <Home />
      ) : view === "methods" ? (
        <Picker />
      ) : view === "library" ? (
        <KnowledgeBase />
      ) : view === "practice" ? (
        <Practice />
      ) : view === "guides" ? (
        <SPSSGuides />
      ) : (
        <Course view={view} initialLesson={initialLesson} />
      )}
      {view === "sandbox" && (
        <>
          <DataAnalyzer />
          <EffectChiLab />
          <HypothesisTheater />
        </>
      )}
    </main>
  );
}
