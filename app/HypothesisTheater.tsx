"use client";

import { useEffect, useRef, useState } from "react";
import { normalCdf, fmt } from "./stat-calc";
import { Readout } from "./Motion";

const titles = [
  "Нулевое распределение H₀",
  "Порог ошибки α",
  "Сдвиг эффекта H₁ (Коэн d)",
  "Мощность 1 − β и p-value",
];
const critical = { 0.05: 1.959964, 0.01: 2.575829, 0.1: 1.644854 };
type Params = {
  n: number;
  d: number;
  alpha: keyof typeof critical;
  time: number;
};
type Plot = import("two.js").default;
const width = 720,
  height = 306;

function inference({ n, d, alpha, time }: Params) {
  const scene = Math.min(3, Math.floor(time / 25));
  const limit = critical[alpha];
  const delta = d * Math.sqrt(n);
  const power = normalCdf(delta - limit) + normalCdf(-delta - limit);
  return { scene, limit, delta, power };
}

function plot(Two: typeof import("two.js").default, canvas: HTMLCanvasElement) {
  return new Two({
    type: Two.Types.canvas,
    domElement: canvas,
    width,
    height,
    ratio: 1,
  });
}

function draw(
  two: Plot,
  canvas: HTMLCanvasElement,
  params: Params,
  colors: string[],
) {
  const { scene, limit, delta, power } = inference(params);
  const [paper, ink, nullColor, altColor] = colors;
  const progress = Math.max(0, Math.min(1, (params.time - 50) / 20));
  const shift = delta * progress * progress * (3 - 2 * progress);
  const end = 4 + shift;
  const x = (z: number) => 28 + ((width - 56) * (z + 4)) / (end + 4);
  const base = 242;
  two.clear();
  two.makeRectangle(width / 2, height / 2, width, height).noStroke().fill =
    paper;
  function curve(
    mean: number,
    color: string,
    left = -4,
    right = end,
    shade = false,
  ) {
    const points: number[] = [];
    for (let i = 0; i <= 180; i++) {
      const z = left + ((right - left) * i) / 180;
      points.push(x(z), base - 164 * Math.exp(-0.5 * (z - mean) ** 2));
    }
    if (shade) points.push(x(right), base, x(left), base);
    const path = two.makePath(...points);
    if (shade) {
      path.noStroke().fill = color;
      path.opacity = 0.42;
    } else {
      path.closed = false;
      path.noFill().stroke = color;
      path.linewidth = 3;
    }
  }
  if (scene > 0) {
    const mean = scene === 3 ? shift : 0;
    const color = scene === 3 ? altColor : nullColor;
    curve(mean, color, -4, -limit, true);
    curve(mean, color, limit, end, true);
    if (scene === 3) curve(mean, nullColor, -limit, limit, true);
    for (const z of [-limit, limit]) {
      const rule = two.makeLine(x(z), 66, x(z), base);
      rule.stroke = ink;
      rule.dashes = [5, 5];
    }
  }
  curve(0, nullColor);
  if (scene >= 2) curve(shift, altColor);
  two.makeLine(24, base, width - 24, base).stroke = ink;
  two.update();
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = ink;
  ctx.font = "bold 21px Arial";
  ctx.fillText(scene + 1 + " / 4   " + titles[scene], 24, 35);
  ctx.font = "17px Arial";
  ctx.textAlign = "center";
  ctx.fillText("0", x(0), 264);
  if (scene > 0)
    for (const z of [-limit, limit]) ctx.fillText(fmt(z, 2), x(z), 264);
  ctx.fillText("z", width - 16, 264);
  ctx.fillStyle = nullColor;
  ctx.fillText("H₀", x(0), 67);
  if (scene >= 2 && shift > 0.4) {
    ctx.fillStyle = altColor;
    ctx.fillText("H₁", x(shift), 67);
  }
  ctx.fillStyle = ink;
  ctx.fillText(
    [
      "H₀: среднее равно заданному значению",
      "Два хвоста · α = " + fmt(params.alpha, 2),
      "n = " +
        params.n +
        "     d = " +
        fmt(params.d, 1) +
        "     сдвиг = " +
        fmt(shift, 2),
      "1 − β = " +
        fmt(power, 3) +
        "     β = " +
        fmt(1 - power, 3) +
        "     при z = 2: p ≈ 0,046",
    ][scene],
    width / 2,
    294,
  );
  ctx.textAlign = "start";
}

export default function HypothesisTheater() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [time, seek] = useState(0);
  const [playing, play] = useState(false);
  const [n, sample] = useState(25);
  const [d, effect] = useState(0.5);
  const [alpha, threshold] = useState<Params["alpha"]>(0.05);
  const [status, report] = useState("");
  const [busy, saving] = useState(false);
  const renderer = useRef<((p: Params) => void) | null>(null);
  const params = { time, n, d, alpha };
  const { scene, limit, power } = inference(params);

  useEffect(() => {
    const element = canvas.current!;
    let instance: Plot | undefined;
    let disposed = false;
    let current: Params | undefined;
    function paint() {
      if (!instance || !current) return;
      const style = getComputedStyle(element);
      draw(
        instance,
        element,
        current,
        ["card", "fg", "primary", "accent"].map((key) =>
          style.getPropertyValue("--sector-" + key).trim(),
        ),
      );
    }
    let frame = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    renderer.current = (p) => {
      const from = current;
      cancelAnimationFrame(frame);
      if (
        !from ||
        reduced.matches ||
        p.time < 50 ||
        (p.d === from.d && p.n === from.n)
      ) {
        current = p;
        paint();
        return;
      }
      const start = performance.now();
      function tween(now: number) {
        const t = Math.min(1, Math.max(0, (now - start) / 200));
        const k = 1 - (1 - t) ** 3;
        current =
          t === 1
            ? p
            : {
                ...p,
                d: from!.d + (p.d - from!.d) * k,
                n: Math.round(from!.n + (p.n - from!.n) * k),
              };
        paint();
        if (t < 1) frame = requestAnimationFrame(tween);
      }
      frame = requestAnimationFrame(tween);
    };
    const observer = new MutationObserver(paint);
    observer.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });
    import("two.js")
      .then(({ default: Two }) => {
        if (disposed) return;
        instance = plot(Two, element);
        paint();
      })
      .catch(() => report("Не удалось построить график."));
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      instance?.dispose();
    };
  }, []);
  useEffect(() => {
    renderer.current?.({ time, n, d, alpha });
  }, [time, n, d, alpha]);

  useEffect(() => {
    if (!playing) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(
      () => {
        if (time >= 100) play(false);
        else
          seek(
            reduced
              ? scene === 1
                ? 70
                : Math.min(100, 25 * (scene + 1))
              : Math.min(100, time + 0.5),
          );
      },
      reduced && time < 100 ? 3500 : 75,
    );
    return () => clearTimeout(timer);
  }, [playing, time, scene]);

  async function download() {
    saving(true);
    report("Подготовка кадров…");
    try {
      const { default: Two } = await import("two.js");
      const lib = await import("gifenc");
      const { GIFEncoder, quantize, applyPalette } =
        "default" in lib && typeof lib.GIFEncoder !== "function"
          ? (lib.default as typeof lib)
          : lib;
      const gif = GIFEncoder();
      const frame = document.createElement("canvas");
      const two = plot(Two, frame);
      try {
        const ctx = frame.getContext("2d")!;
        for (const t of [
          0,
          25,
          ...Array.from({ length: 21 }, (_, i) => 50 + i),
          75,
        ]) {
          draw(two, frame, { ...params, time: t }, [
            "#fffdf9",
            "#141518",
            "#7a1e3a",
            "#1e6b5c",
          ]);
          const data = ctx.getImageData(0, 0, width, height).data;
          const palette = quantize(data, 64);
          gif.writeFrame(applyPalette(data, palette), width, height, {
            palette,
            delay: t < 50 || t >= 70 ? 2400 : 100,
          });
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        gif.finish();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([new Uint8Array(gif.bytes())], { type: "image/gif" }),
        );
        a.download = "statlab-hypotheses.gif";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        report("GIF готов. Загрузка началась.");
      } finally {
        two.dispose();
      }
    } catch {
      report("Не удалось создать GIF. Повторите попытку.");
    } finally {
      saving(false);
    }
  }
  function step(value: number) {
    play(false);
    seek(value);
  }
  return (
    <section
      className="sheet theater"
      id="theater"
      aria-labelledby="theater-title"
    >
      <div className="sector-eyebrow">Двусторонний z-тест · одна выборка</div>
      <h2 id="theater-title">Кинотеатр гипотез</h2>
      <p>
        Стандартное отклонение в популяции известно. По горизонтали отложена
        статистика z, по вертикали — плотность вероятности.
      </p>
      <div className="theater-grid">
        <div>
          <canvas
            ref={canvas}
            width={width}
            height={height}
            role="img"
            aria-label={titles[scene]}
            aria-describedby="caption"
          />
          <input
            type="range"
            aria-label="Шкала времени"
            min="0"
            max="100"
            step="0.5"
            value={time}
            aria-valuetext={Math.round(time) + " %"}
            onChange={(e) => step(+e.target.value)}
          />
          <div className="actions">
            <button
              disabled={!scene}
              onClick={() => step(scene === 3 ? 70 : (scene - 1) * 25)}
            >
              Назад
            </button>
            <button
              className="primary"
              onClick={() => {
                if (time === 100) seek(0);
                play(!playing);
              }}
            >
              {playing ? "Пауза" : "Смотреть"}
            </button>
            <button
              disabled={scene === 3}
              onClick={() => step(scene === 1 ? 70 : (scene + 1) * 25)}
            >
              Далее
            </button>
          </div>
        </div>
        <div>
          <label>
            Порог ошибки α{" "}
            <select
              value={alpha}
              onChange={(e) => threshold(+e.target.value as Params["alpha"])}
            >
              {[0.05, 0.01, 0.1].map((a) => (
                <option key={a} value={a}>
                  {fmt(a, 2)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Эффект Коэна d = {fmt(d, 1)}
            <input
              type="range"
              min="0.2"
              max="1.4"
              step="0.1"
              value={d}
              onChange={(e) => effect(+e.target.value)}
            />
          </label>
          <label>
            Объём выборки n = {n}
            <input
              type="range"
              min="5"
              max="100"
              value={n}
              onChange={(e) => sample(+e.target.value)}
            />
          </label>
          <p>
            n = <Readout value={n} digits={0} /> · d = <Readout value={d} /> · α
            = <Readout value={alpha} />
          </p>
          <b>
            Мощность 1 − β = <Readout value={power * 100} digits={1} />%
          </b>
        </div>
      </div>
      <div aria-live="polite" id="caption">
        <h3>
          {scene + 1} / 4 · {titles[scene]}
        </h3>
        <p>
          {
            [
              "Если H₀ верна, выборочные средние колеблются вокруг заданного значения. После стандартизации центр распределения равен нулю.",
              "При H₀ в каждый хвост попадает доля α/2. Отвергаем H₀, если |z| превышает " +
                fmt(limit, 3) +
                ".",
              "При H₁ центр второй кривой смещается на d√n. При том же эффекте большая выборка помогает различить распределения.",
              "Площадь под H₁ за пунктирными границами — мощность. Между границами остаётся вероятность пропустить эффект β = " +
                fmt(1 - power, 3) +
                ". Для примера, при наблюдаемом z = 2 двустороннее p ≈ 0,046. При выбранном α " +
                (alpha > 0.046 ? "отвергаем" : "не отвергаем") +
                " H₀.",
            ][scene]
          }
        </p>
      </div>
      <button disabled={busy} onClick={download}>
        Скачать разбор (GIF)
      </button>
      <p role="status">{status}</p>
    </section>
  );
}
