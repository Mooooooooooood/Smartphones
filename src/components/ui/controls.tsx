"use client";

import { useEffect, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { fx } from "@/lib/feedback";
import { Sign } from "./art";

type Look = { tone?: "quiet" | "gold" | "bad"; small?: boolean; className?: string; children: ReactNode; onClick?: () => void };
const look = ({ tone = "quiet", small, className = "" }: Look) => `btn ${tone === "quiet" ? "" : `btn-${tone}`} ${small ? "btn-small" : ""} ${className}`;

/** Gold only for the one thing the screen is about. */
export function Button({ tone, small, className, onClick, children, ...rest }: Look & Omit<ComponentProps<"button">, "onClick">) {
  return (
    <button type="button" className={look({ tone, small, className, children })} onClick={() => { fx.tap(); onClick?.(); }} {...rest}>
      {children}
    </button>
  );
}
export function LinkButton({ tone, small, className, onClick, children, href, ...rest }: Look & { href: string; "aria-label"?: string; "aria-current"?: "page" }) {
  return (
    <Link href={href} className={look({ tone, small, className, children })} onClick={() => { fx.tap(); onClick?.(); }} {...rest}>
      {children}
    </Link>
  );
}

/** A line in a list: picture, name, one line about it, and where it stands or leads. */
export function Row({ href, picture, title, children, right }: { href?: string; picture?: ReactNode; title: string; children: ReactNode; right?: ReactNode }) {
  const inside = (
    <>
      {picture}
      <span className="min-w-0 flex-1">
        <span className="block text-m font-m big:text-s">{title}</span>
        <span className="block text-soft">{children}</span>
      </span>
      {right ? <span className="big:w-full big:pl-15">{right}</span> : href ? <Sign name="next" className="text-soft big:hidden" /> : null}
    </>
  );
  const look = "box flex min-h-17 items-center gap-3 p-2 big:flex-wrap";
  return href ? <Link href={href} className={look} onClick={fx.tap}>{inside}</Link> : <div className={look}>{inside}</div>;
}

export function Meter({ value, label, fill, className = "" }: { value: number; label?: string; fill?: string; className?: string }) {
  const part = Math.max(0, Math.min(1, value));
  return (
    <div className={`meter ${className}`} {...(label ? { role: "progressbar", "aria-label": label, "aria-valuenow": Math.round(part * 100), "aria-valuemin": 0, "aria-valuemax": 100 } : { "aria-hidden": true })}>
      <i style={{ "--part": part, "--fill": fill } as CSSProperties} />
    </div>
  );
}

export function Switch({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => { fx.tap(); onChange(!on); }} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-s">
      <span className="min-w-0 flex-1">{children}</span>
      <span className="flex items-center gap-2 text-soft" aria-hidden>
        {on ? "On" : "Off"}
        <span className="box block h-[calc(12*var(--px))] w-[calc(24*var(--px))]" style={{ background: on ? "#2a8d66" : "#0d0920" }}>
          <span className="box absolute top-0 size-[calc(12*var(--px))] bg-cream transition-[left] duration-100" style={{ margin: 0, left: on ? "50%" : 0 }} />
        </span>
      </span>
    </button>
  );
}

/** One of a few. The chosen one is framed in white and sits lower. */
export function Segments<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="evenly gap-1">
      {options.map((o) => (
        <Button key={o.value} small role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}>{o.label}</Button>
      ))}
    </div>
  );
}

/** A window over the screen. The browser holds the focus inside, closes it on Escape and hushes what lies behind. Afterwards the reading goes on at the button that opened it, or on the page if that is gone. */
export function Sheet({ open, onClose, label, className = "", children }: { open: boolean; onClose: () => void; label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const d = ref.current!, from = document.activeElement as HTMLElement;
    d.showModal();
    d.scrollTop = 0; // a long window opens at its beginning, wherever its first button is
    if (d.classList.contains("full")) d.focus(); // a whole screen: its name is read first, and no button starts out framed
    return () => {
      d.close();
      setTimeout(() => { // what comes instead is there by then, and has perhaps taken the focus
        if (document.activeElement !== document.body) return;
        if (from.isConnected) from.focus({ preventScroll: true });
        if (document.activeElement === document.body) document.getElementById("main")!.focus({ preventScroll: true });
      });
    };
  }, [open]);
  return (
    <dialog ref={ref} tabIndex={-1} aria-label={label} className={className} onClose={(e) => { if (open && e.target === e.currentTarget) onClose(); /* a window inside this one closes for itself */ }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open ? children : null}
    </dialog>
  );
}
/** The head of a window: its name and the way out. */
export function SheetHead({ title, onClose, children }: { title: string; onClose: () => void; children?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      <h2 className="flex-1 text-l">{title}</h2>
      {children}
      <button type="button" className="icon-btn -mr-2" aria-label="Close" onClick={() => { fx.tap(); onClose(); }}><Sign name="close" /></button>
    </div>
  );
}

/** Before something that can't be taken back. The safe answer comes first. */
export function Ask({ open, title, children, yes, no, tone = "bad", onYes, onNo }: { open: boolean; title: string; children: ReactNode; yes: string; no: string; tone?: "gold" | "bad"; onYes: () => void; onNo: () => void }) {
  return (
    <Sheet open={open} onClose={onNo} label={title}>
      <div className="box p-4">
        <h2 className="text-l">{title}</h2>
        <p className="mt-2 text-s text-soft">{children}</p>
        <div className="mt-4 grid gap-2">
          <Button onClick={onNo}>{no}</Button>
          <Button tone={tone} onClick={onYes}>{yes}</Button>
        </div>
      </div>
    </Sheet>
  );
}
