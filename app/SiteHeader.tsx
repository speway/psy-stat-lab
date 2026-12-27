"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { glide, spring } from "./Motion";
import { useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { navigation } from "./navigation";
import { lessons } from "./course";
import { Meter, useProgress } from "./Shared";

export default function SiteHeader() {
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const { done } = useProgress();
  // Keep direct lesson links in the closed server-rendered dialog.
  const [drawer, setDrawer] = useState<"idle" | "open" | "closing">("idle");
  useLayoutEffect(() => {
    if (drawer === "open") dialog.current?.showModal();
  }, [drawer]);
  const routes = (scope: string) =>
    navigation.map((n) => (
      <Link
        key={n.view}
        aria-current={path === n.href ? "page" : undefined}
        href={n.href}
        onClick={scope === "drawer" ? () => setDrawer("closing") : undefined}
      >
        {path === n.href && (
          <motion.span
            aria-hidden
            className="active-mark"
            layoutId={scope}
            transition={spring}
          />
        )}
        {n.label}
      </Link>
    ));
  return (
    <header className="chrome">
      <div>
        <Link href="/" className="wordmark">
          <span>Σ</span>СтатЛаб
        </Link>
        <nav>{routes("header")}</nav>
        <button
          onClick={() => {
            setDrawer("open");
          }}
          aria-haspopup="dialog"
        >
          ☰ Курс
        </button>
        <button
          className="theme"
          aria-label="Сменить тему"
          onClick={() => {
            const root = document.documentElement;
            root.dataset.theme =
              root.dataset.theme === "observatory" ? "studio" : "observatory";
            try {
              localStorage.setItem("psy-stat-lab-theme", root.dataset.theme);
            } catch {}
          }}
        >
          <span>☾</span>
          <span>☀</span>
        </button>
      </div>
      <dialog
        ref={dialog}
        onCancel={(event) => {
          event.preventDefault();
          setDrawer("closing");
        }}
        aria-label="Оглавление курса"
      >
        <AnimatePresence
          initial={false}
          onExitComplete={() => {
            dialog.current?.close();
            setDrawer("idle");
          }}
        >
          {drawer !== "closing" && (
            <motion.div
              {...glide}
              animate={drawer === "open" ? glide.animate : glide.initial}
              className="drawer-content"
            >
              <button onClick={() => setDrawer("closing")}>Закрыть ×</button>
              <nav>{routes("drawer")}</nav>
              <Meter />
              {lessons.map((l) => (
                <a href={l.href} key={l.id}>
                  {l.id}　{l.title} {done.includes(l.id) ? "✓" : ""}
                </a>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </dialog>
    </header>
  );
}
