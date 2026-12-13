"use client";

import Link from "next/link";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { navigation } from "./navigation";
import { lessons } from "./course";
import { Meter, useProgress } from "./Shared";

export default function SiteHeader() {
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const { done } = useProgress();
  const routes = navigation.map((n) => (
    <a
      key={n.view}
      aria-current={path === n.href ? "page" : undefined}
      href={n.href}
    >
      {n.label}
    </a>
  ));
  return (
    <header className="chrome">
      <div>
        <Link href="/" className="wordmark">
          <span>Σ</span>СтатЛаб
        </Link>
        <nav>{routes}</nav>
        <button
          onClick={() => dialog.current?.showModal()}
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
      <dialog ref={dialog} aria-label="Оглавление курса">
        <button onClick={() => dialog.current?.close()}>Закрыть ×</button>
        <nav>{routes}</nav>
        <Meter />
        {lessons.map((l) => (
          <a href={l.href} key={l.id}>
            {l.id}　{l.title} {done.includes(l.id) ? "✓" : ""}
          </a>
        ))}
      </dialog>
    </header>
  );
}
