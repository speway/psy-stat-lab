"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { navigation } from "./navigation";

export default function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const current = navigation.find((item) => item.href === path);

  return (
    <header className="site-header" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <a className="skip-link" href="#content">К содержанию</a>
      <Link className="brand" href="/" aria-label="СтатЛаб — на главную"
        aria-current={path === "/" ? "page" : undefined} onClick={() => setOpen(false)}>
        <span className="brand-mark" aria-hidden="true">Σ</span>
        <span><strong>СТАТЛАБ</strong><small>психология × данные</small></span>
      </Link>
      <button type="button" className="menu-toggle" ref={toggle} aria-expanded={open}
        aria-label={open ? "Закрыть меню" : `Разделы, сейчас — ${current?.label ?? "Главная"}`}
        aria-controls="sections" onClick={() => setOpen(!open)}>
        {open ? "Закрыть меню" : current?.label ?? "Разделы"}
        <span aria-hidden="true">{open ? "×" : "☰"}</span>
      </button>
      <nav id="sections" aria-label="Основная навигация" data-open={open}>
        {navigation.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            onClick={() => setOpen(false)}>{label}</Link>
        ))}
      </nav>
    </header>
  );
}
