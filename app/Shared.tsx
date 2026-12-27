"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { glide, spring } from "./Motion";
import { glossary } from "./glossary";
import { lessons, methods, type Key } from "./course";

const storageKey = "psy-stat-lab-progress-v1";
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener("course", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("course", refresh);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(storageKey) || "";
  } catch {
    return "";
  }
}
function read(raw: string) {
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    value = null;
  }
  return {
    last: lessons.find((l) => l.id === value?.last),
    done: lessons
      .filter((l) => Array.isArray(value?.done) && value.done.includes(l.id))
      .map((l) => l.id),
  };
}
export function useProgress() {
  return read(useSyncExternalStore(subscribe, snapshot, () => ""));
}
export function update(id: string, toggle = false) {
  const { done } = read(snapshot());
  const ids = new Set(done);
  if (toggle) {
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
  }
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ last: id, done: [...ids] }),
    );
    window.dispatchEvent(new Event("course"));
    return true;
  } catch {
    return false;
  }
}
export function Meter() {
  const { done } = useProgress();
  return (
    <div className="meter">
      Пройдено {done.length} из {lessons.length} уроков
      <progress
        aria-label="Пройдено уроков"
        value={done.length}
        max={lessons.length}
      />
    </div>
  );
}

export function StatTerm({
  term,
  label = term,
}: {
  term: string;
  label?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const el = useRef<HTMLSpanElement>(null);
  const [left, setLeft] = useState(0);
  const [above, setAbove] = useState(false);
  const pinned = useRef(false);
  function show() {
    const x = el.current!.getBoundingClientRect().left;
    setLeft(Math.max(8 - x, Math.min(0, window.innerWidth - 320 - x)));
    setAbove(
      el.current!.getBoundingClientRect().bottom > window.innerHeight - 240,
    );
    setOpen(true);
  }
  useEffect(() => {
    if (!open) {
      pinned.current = false;
      return;
    }
    function dismiss(e: Event) {
      if (!el.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <span
      className="term"
      ref={el}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") show();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse" && !pinned.current) setOpen(false);
      }}
    >
      <button
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onBlur={() => {
          pinned.current = false;
          setOpen(false);
        }}
        onClick={() => {
          if (open && pinned.current) {
            pinned.current = false;
            setOpen(false);
          } else {
            pinned.current = true;
            show();
          }
        }}
      >
        {label}
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            {...glide}
            role="tooltip"
            id={id}
            style={{
              left,
              top: above ? "auto" : "100%",
              bottom: above ? "100%" : "auto",
            }}
          >
            <b>Простыми словами</b>
            {glossary[term][0]}
            <b>Пример из психологии</b>
            {glossary[term][1]}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function Switch({
  items,
  value,
  change,
  label,
}: {
  items: string[];
  value: number;
  change: (n: number) => void;
  label: string;
}) {
  const indicator = useId();
  return (
    <div role="group" aria-label={label} className="choices">
      {items.map((item, i) => (
        <button
          key={item}
          aria-pressed={i === value}
          onClick={() => change(i)}
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key))
              return;
            e.preventDefault();
            const next =
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? items.length - 1
                  : (i + (e.key === "ArrowRight" ? 1 : -1) + items.length) %
                    items.length;
            (
              e.currentTarget.parentElement!.children[next] as HTMLElement
            ).focus();
            change(next);
          }}
        >
          {i === value && (
            <motion.span
              aria-hidden
              className="active-mark"
              layoutId={indicator}
              transition={spring}
            />
          )}
          <span className="choice-label">{item}</span>
        </button>
      ))}
    </div>
  );
}
const vocabulary = Object.keys(glossary).sort((a, b) => b.length - a.length);
const termPattern = new RegExp(
  "(?<![\\p{L}\\p{N}])(" + vocabulary.join("|") + ")(?![\\p{L}\\p{N}])",
  "giu",
);
export function Explain({ text }: { text: string }) {
  return (
    <>
      {text.split(termPattern).map((part, i) => {
        if (i % 2 === 0) return part;
        const key = vocabulary.find(
          (word) => word.toLowerCase() === part.toLowerCase(),
        );
        return key ? <StatTerm key={i} term={key} label={part} /> : part;
      })}
    </>
  );
}

export function Hypothesis({ code }: { code: Key }) {
  const m = methods[code];
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.div key={code} {...glide} className="sheet hypothesis">
        <div>
          <b>На человеческом языке</b>
          <p>
            <Explain text={m.plain} />
          </p>
        </div>
        <div>
          <b>Как записать в диплом</b>
          <p>
            <strong>H₀</strong> <Explain text={m.h0} />
          </p>
          <p>
            <strong>H₁</strong> <Explain text={m.h1} />
          </p>
        </div>
        <div>
          <b>Главная ловушка</b>
          <p>
            <Explain text={m.trap} />
          </p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
