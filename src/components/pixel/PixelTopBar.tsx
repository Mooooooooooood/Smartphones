"use client";

import { useState } from "react";
import { useProfileStore, selectLevel, puzzlesSolvedCount } from "@/state/profileStore";
import { CoinIcon, GemIcon, StarIcon, GearGlyph } from "@/components/pixel/PixelIcon";
import PixelSettingsModal from "@/components/pixel/PixelSettingsModal";
import PixelShopModal from "@/components/pixel/PixelShopModal";
import PlayerAvatar from "@/components/pixel/PlayerAvatar";
import { usePlayerPiece } from "@/lib/playerIdentity";
import { pieceTitle } from "@/content/pieceUnlocks";

/**
 * The arcade status strip. Left: the player's avatar piece + level badge + XP
 * track. Right: the spendable coin balance (taps to open the Shop), a gem stat
 * (puzzles solved), an optional star, and the settings gear.
 */
export default function PixelTopBar({ star = false }: { star?: boolean }) {
  const xp = useProfileStore((s) => s.xp);
  const coins = useProfileStore((s) => s.coins);
  const solvedIds = useProfileStore((s) => s.solvedPuzzleIds);
  const trouble = useProfileStore((s) => s.trouble);
  const piece = usePlayerPiece();
  const lvl = selectLevel(xp);
  const gems = puzzlesSolvedCount(solvedIds);
  const stars = Math.round(xp / 32);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);

  const fmt = (n: number) => (n > 9999 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}k` : n.toLocaleString());

  return (
    <>
    <div className="px-panel flex items-center gap-1.5 px-2 py-1.5">
      {/* player avatar */}
      <span className="px-inset flex h-8 w-8 shrink-0 items-center justify-center">
        <PlayerAvatar size={24} />
      </span>
      {/* level badge + worn character */}
      <div className="px-inset flex shrink-0 flex-col justify-center gap-0.5 px-1.5 py-0.5 leading-none">
        <div className="flex items-center gap-1">
          <span className="px-label text-[0.5rem] text-brass">Lv</span>
          <span className="font-display text-[0.62rem] leading-none text-cream">{lvl.level}</span>
        </div>
        <span className="px-label text-[0.4rem] text-good" title={pieceTitle(piece)}>{piece[0].toUpperCase() + piece.slice(1)}</span>
      </div>
      {/* xp track */}
      <div className="px-track h-3 min-w-0 flex-1">
        <div className="px-track-fill" style={{ width: `${Math.round(lvl.progress * 100)}%`, "--fill": "var(--color-good)" } as React.CSSProperties} />
      </div>
      {/* coin balance — opens the shop */}
      <button type="button" onClick={() => setShopOpen(true)} aria-label="Open shop" className="px-inset flex shrink-0 items-center gap-1 py-1 pl-1.5 pr-1 active:translate-y-0.5">
        <CoinIcon size={13} />
        <span className="font-display text-[0.56rem] leading-none text-cream">{fmt(coins)}</span>
        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border border-[var(--px-edge)] bg-bad text-[0.5rem] font-bold leading-none text-[color:var(--color-on-bad)]" aria-hidden>+</span>
      </button>
      <Capsule icon={<GemIcon size={13} />} value={fmt(gems)} />
      {star ? <Capsule icon={<StarIcon size={13} />} value={fmt(stars)} /> : null}
      <button type="button" onClick={() => setSettingsOpen(true)} aria-label="Settings" className="px-inset flex h-7 w-7 shrink-0 items-center justify-center text-muted2 active:translate-y-0.5">
        <GearGlyph size={15} />
      </button>
      <PixelSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <PixelShopModal open={shopOpen} onClose={() => setShopOpen(false)} />
    </div>
    {trouble ? (
      <p role="alert" className="px-inset px-2.5 py-2 text-[0.8rem] text-cream">
        {trouble === "read"
          ? "Your saved progress can't be read right now. It is still on this device. Close Pawnquest and open it again; what you do until then isn't saved."
          : "Your progress can't be saved on this device right now."}
      </p>
    ) : null}
    </>
  );
}

function Capsule({ icon, value }: { icon: React.ReactNode; value: string }) {
  return (
    <span className="px-inset flex shrink-0 items-center gap-1 py-1 pl-1.5 pr-1.5">
      {icon}
      <span className="font-display text-[0.56rem] leading-none text-cream">{value}</span>
    </span>
  );
}
