"use client";

import { useEffect, useRef, useState } from "react";

type CopyProps = { text: string; label: string; className?: string };

export default function CopyButton({ text, label, className }: CopyProps) {
  const [message, setMessage] = useState("");
  const timeout = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timeout.current), []);

  async function copy() {
    window.clearTimeout(timeout.current);
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Скопировано ✓");
    } catch {
      setMessage("Нет доступа к буферу обмена");
    }
    timeout.current = window.setTimeout(() => setMessage(""), 3000);
  }

  return (
    <button type="button" className={className} onClick={copy} aria-live="polite" aria-atomic="true">
      {message || label}
    </button>
  );
}
