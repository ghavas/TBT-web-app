"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type MenuItem = { href: string; label: string; current?: boolean; download?: boolean };

// A dropdown menu of links. The list uses fixed positioning so tables that scroll sideways don't cut it off.
export default function Menu({ label, items, small, name }: { label: string; items: MenuItem[]; small?: boolean; name?: string }) {
  const [at, setAt] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const open = at !== null;

  function toggle() {
    if (open) return setAt(null);
    const r = trigger.current!.getBoundingClientRect();
    const w = document.documentElement.clientWidth;
    const right = Math.min(Math.max(8, w - r.right), Math.max(8, w - 248));
    const roomBelow = window.innerHeight - r.bottom;
    const needs = items.length * 44 + 20;
    setAt(roomBelow < needs && r.top > roomBelow ? { bottom: window.innerHeight - r.top + 6, right } : { top: r.bottom + 6, right });
  }

  useEffect(() => {
    if (!open) return;
    const close = () => setAt(null);
    const outside = (e: Event) => { if (!root.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { close(); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <div className="menu" ref={root}>
      <button ref={trigger} type="button" className={`menu-open${small ? " small" : ""}`} aria-expanded={open} aria-label={name} onClick={toggle}>
        {label} <span aria-hidden="true">▾</span>
      </button>
      {at && (
        <ul className="menu-list" style={at}>
          {items.map((i) => (
            <li key={i.href}>
              {i.download ? (
                <a href={i.href} onClick={() => setAt(null)}>{i.label}</a>
              ) : (
                <Link href={i.href} aria-current={i.current ? "page" : undefined} onClick={() => setAt(null)}>{i.label}</Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
