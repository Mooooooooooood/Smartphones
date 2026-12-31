"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import atlas from "@/art/atlas.json";
import { runOf, selectLevel, useProfileStore } from "@/state/profileStore";
import { usePlayerColor } from "@/lib/playerColor";
import { usePlayerPiece } from "@/lib/playerIdentity";
import { fx } from "@/lib/feedback";
import SettingsSheet from "@/features/settings/SettingsSheet";
import ShopSheet from "@/features/shop/ShopSheet";
import { Count, Face, Icon, Sign, type Kind } from "./art";
import { Meter } from "./controls";

export const FORM: Record<string, Kind> = { pawn: "p", knight: "n", bishop: "b", rook: "r", queen: "q", king: "k" };
/** The player's hero as the art knows it: which form, which colour. */
export function useHero(): { form: Kind; color: string } {
  const form = FORM[usePlayerPiece()];
  const color = usePlayerColor();
  return { form, color };
}

/** Level, day streak, coins and settings, on the five main screens. */
export function TopBar() {
  const xp = useProfileStore((s) => s.xp);
  const coins = useProfileStore((s) => s.coins);
  const run = useProfileStore(runOf);
  const { form, color } = useHero();
  const [open, setOpen] = useState<"settings" | "shop" | null>(null);
  const level = selectLevel(xp);
  return (
    <>
      <header className="flex min-h-12 flex-wrap items-center gap-2">
        <Link href="/profile" aria-label={`Level ${level.level}, your profile`} className="flex min-w-0 flex-1 items-center gap-2" onClick={fx.tap}>
          <span className="box box-raised overflow-hidden [--px:2px]"><Face sheet={`hero-${color}`} row={atlas.forms.indexOf(form)} className="-mb-1" /></span>
          <span className="@container block max-w-32 min-w-0 flex-1 text-s">
            <span className="block whitespace-nowrap"><span className="@max-[7.5ch]:sr-only">Level </span>{level.level}</span>
            <Meter value={level.progress} />
          </span>
        </Link>
        {run ? <Count icon="flame" size={16} what={`A run of ${run} ${run === 1 ? "day" : "days"}`} className="text-s">{run}</Count> : null}
        <button type="button" className="icon-btn !flex items-center text-s" onClick={() => { fx.tap(); setOpen("shop"); }}><Icon name="coin" />{coins.toLocaleString("en")}<span className="sr-only"> coins. Open shop</span></button>
        <button type="button" aria-label="Settings" className="icon-btn -mr-2" onClick={() => { fx.tap(); setOpen("settings"); }}><Sign name="gear" /></button>
      </header>
      <SettingsSheet open={open === "settings"} onClose={() => setOpen(null)} />
      <ShopSheet open={open === "shop"} onClose={() => setOpen(null)} />
    </>
  );
}

/** Said on every screen: the player should know at once when progress is not being kept. */
export function Trouble() {
  const trouble = useProfileStore((s) => s.trouble);
  return trouble ? (
    <p role="alert" className="box box-bad m-3 mt-[calc(12px+env(safe-area-inset-top))] p-3">
      {trouble === "read"
        ? "Your saved progress can't be read right now. It is still on this device. Close Pawnquest and open it again; what you do until then isn't saved."
        : "Your progress can't be saved on this device right now."}
    </p>
  ) : null;
}

const TABS = [["/", "Home", "home"], ["/academy", "Academy", "book"], ["/puzzles", "Puzzles", "puzzle"], ["/play", "Play", "swords"], ["/profile", "Profile", "helmet"]];
export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar">
      {TABS.map(([href, label, icon]) => (
        <Link key={href} href={href} aria-current={(href === "/" ? path === "/" : path.startsWith(href) || (href === "/academy" && path.startsWith("/openings"))) ? "page" : undefined} onClick={fx.tap}>
          <Icon name={icon} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** Above a board: the way out, how far along, and at most one more thing. */
export function StageBar({ exit, exitLabel = "Leave", children, right }: { exit: string | (() => void); exitLabel?: string; children?: ReactNode; right?: ReactNode }) {
  const sign = <Sign name="close" />;
  return (
    <header className="stage-bar">
      {typeof exit === "string" ? <Link href={exit} aria-label={exitLabel} className="icon-btn" onClick={fx.tap}>{sign}</Link> : <button type="button" aria-label={exitLabel} className="icon-btn" onClick={() => { fx.tap(); exit(); }}>{sign}</button>}
      <div className="min-w-0 flex-1 text-center text-s">{children}</div>
      <div className="flex min-w-11 justify-end text-s">{right}</div>
    </header>
  );
}
