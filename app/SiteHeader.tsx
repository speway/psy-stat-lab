"use client";

import Link from "next/link";
import { motion } from "motion/react";
import Sun from "lucide-react/icons/sun";
import Moon from "lucide-react/icons/moon";
import Contrast from "lucide-react/icons/contrast";
import Check from "lucide-react/icons/check";
import Menu from "lucide-react/icons/menu";
import X from "lucide-react/icons/x";
import ArrowUp from "lucide-react/icons/arrow-up";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { navigation } from "./navigation";
import { lessons } from "./course";
import { Meter, useProgress } from "./Shared";
import { spring } from "./Motion";

const themes = [
  ["studio", "Светлая", Sun],
  ["observatory", "Ночная", Moon],
  ["high-contrast", "Высокий контраст", Contrast],
] as const;

function subscribe(refresh: () => void) {
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function ScrollToTop() {
  const [visible, show] = useState(false);
  useEffect(() => {
    const update = () => show(window.scrollY > 480);
    update();
    window.addEventListener("scroll", update);
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    visible && (
      <button
        className="sector-back-top"
        aria-label="К началу страницы"
        onClick={() => {
          document
            .getElementById("main-content")
            ?.focus({ preventScroll: true });
          window.scrollTo({ top: 0 });
        }}
      >
        <ArrowUp />
      </button>
    )
  );
}

export default function SiteHeader() {
  const path = usePathname();
  const { done } = useProgress();
  const [open, toggle] = useState(false);
  const [menu, expand] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const theme = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme,
    () => "studio",
  );
  const [, label, Icon] = themes.find(([id]) => id === theme) ?? themes[0];

  useEffect(() => {
    if (!open) return;
    const returnFocus = burger.current;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    const background = document.querySelectorAll<HTMLElement>(
      "main, body > footer",
    );
    background.forEach((el) => (el.inert = true));
    const desktop = matchMedia("(min-width:1280px)");
    const close = () => toggle(false);
    desktop.addEventListener("change", close);
    drawer.current?.querySelector("a")?.focus();
    function trap(event: KeyboardEvent) {
      if (event.key === "Escape") close();
      if (event.key !== "Tab") return;
      const items = [
        burger.current,
        ...drawer.current!.querySelectorAll<HTMLElement>("a,button"),
      ];
      const index = items.findIndex((el) => el === document.activeElement);
      event.preventDefault();
      items[
        (index + (event.shiftKey ? -1 : 1) + items.length) % items.length
      ]?.focus();
    }
    document.addEventListener("keydown", trap);
    return () => {
      desktop.removeEventListener("change", close);
      document.removeEventListener("keydown", trap);
      background.forEach((el) => (el.inert = false));
      root.style.overflow = overflow;
      returnFocus?.focus({ preventScroll: true });
    };
  }, [open]);

  const buttons = themes.map(([id, text, Symbol]) => (
    <button
      key={id}
      className="sector-dropdown-item"
      aria-pressed={theme === id}
      onClick={() => {
        document.documentElement.dataset.theme = id;
        try {
          localStorage.setItem("psy-stat-lab-theme", id);
        } catch {}
        if (menu) trigger.current?.focus();
        expand(false);
      }}
    >
      <Symbol size={18} />
      {text}
      {id === theme && <Check size={16} />}
    </button>
  ));
  const routes = (mobile: boolean) =>
    navigation.map((n) => (
      <Link
        key={n.view}
        href={n.href}
        className={mobile ? undefined : "sector-nav-link"}
        aria-current={path === n.href ? "page" : undefined}
        onClick={() => toggle(false)}
      >
        {n.label}
        {!mobile && path === n.href && (
          <motion.span
            className="sector-nav-indicator"
            layoutId="statlab-nav"
            transition={spring}
          />
        )}
      </Link>
    ));

  return (
    <>
      <a href="#main-content" className="sector-skip-link">
        Перейти к содержимому
      </a>
      <header className="sector-header">
        <div className="sector-container sector-header-inner">
          <Link href="/" className="sector-brand" onClick={() => toggle(false)}>
            <span aria-hidden className="sector-brand-mark">
              Σ
            </span>
            <span className="sector-brand-copy">
              <span className="sector-brand-title">СтатЛаб</span>
              <span className="sector-brand-subtitle">
                Психостатистика и анализ
              </span>
            </span>
          </Link>
          <nav className="sector-nav" aria-label="Разделы курса">
            {routes(false)}
          </nav>
          <div
            className="sector-desktop-utils sector-theme-wrap"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) expand(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                expand(false);
                trigger.current?.focus();
              }
            }}
          >
            <button
              ref={trigger}
              className="sector-dropdown-trigger"
              aria-expanded={menu}
              aria-label={"Тема оформления · " + label}
              onClick={() => expand(!menu)}
            >
              <Icon size={19} />
              <span>Тема</span>
            </button>
            {menu && <div className="sector-dropdown-panel">{buttons}</div>}
          </div>
          <button
            ref={burger}
            className="sector-burger-btn"
            aria-expanded={open}
            aria-controls="course-drawer"
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
            onClick={() => toggle(!open)}
          >
            <motion.span
              key={String(open)}
              initial={{ rotate: -45 }}
              animate={{ rotate: 0 }}
            >
              {open ? <X /> : <Menu />}
            </motion.span>
          </button>
        </div>
        {open && (
          <div
            className="sector-drawer-overlay"
            onClick={() => toggle(false)}
          />
        )}
        <div
          id="course-drawer"
          hidden={!open}
          ref={drawer}
          className="sector-drawer"
        >
          <nav className="sector-drawer-links" aria-label="Разделы курса">
            {routes(true)}
          </nav>
          <div className="sector-drawer-theme-row">{buttons}</div>
          <div className="sector-drawer-controls">
            <Meter />
            {lessons.map((l) => (
              <a key={l.id} href={l.href} onClick={() => toggle(false)}>
                {l.id} · {l.title}
                {done.includes(l.id) && " ✓"}
              </a>
            ))}
          </div>
        </div>
      </header>
      {!open && <ScrollToTop />}
    </>
  );
}
