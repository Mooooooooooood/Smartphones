"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { exportAll, importAll, resetAll, saveCopy, shareFromApp } from "@/data/backup";
import { todayKey } from "@/domain/progression/leveling";
import { APP_VERSION } from "@/lib/version";
import { isNative } from "@/lib/native";
import { PLAYER_COLORS, isColorOwned, setPlayerColor, usePlayerColor } from "@/lib/playerColor";
import { useProfileStore } from "@/state/profileStore";
import { useSoundOn, setSoundOn, useVolume, setVolume } from "@/lib/sound";
import { coach } from "@/lib/choices";
import { useMusicOn, setMusicOn, useMusicVolume, setMusicVolume } from "@/lib/music";
import { useHapticsOn, setHapticsOn, hapticsSupported } from "@/lib/haptics";
import { setReadingFont, setTheme, useReadingFont, useTheme } from "@/lib/theme";
import { fx } from "@/lib/feedback";
import { Hero, Sign } from "@/components/ui/art";
import { useHero } from "@/components/ui/bars";
import { Ask, Button, Segments, Sheet, SheetHead, Switch } from "@/components/ui/controls";

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-6">
    <h3 className="mb-2 text-m">{title}</h3>
    <div className="box px-3 py-1">{children}</div>
  </section>
);

function Slider({ of, value, onChange, onDone, disabled }: { of: string; value: number; onChange: (v: number) => void; onDone?: () => void; disabled: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-3 has-disabled:text-soft">
      <span className="min-w-24 shrink-0">Loudness</span>
      <input type="range" aria-label={`Loudness of the ${of}`} min={0} max={100} step={5} value={Math.round(value * 100)} disabled={disabled} style={{ "--part": value } as CSSProperties} onChange={(e) => onChange(Number(e.target.value) / 100)} onPointerUp={onDone} onKeyUp={onDone} />
    </label>
  );
}

export default function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [asking, setAsking] = useState<{ backup: unknown } | "erase" | null>(null);
  const owned = useProfileStore((s) => s.owned);
  const theme = useTheme();
  const font = useReadingFont();
  const soundOn = useSoundOn();
  const volume = useVolume();
  const warned = coach.useValue() !== "off";
  const musicOn = useMusicOn();
  const musicVolume = useMusicVolume();
  const hapticsOn = useHapticsOn();
  const color = usePlayerColor();
  const { form } = useHero();

  async function save() {
    setStatus(null);
    setBusy(true);
    try {
      const text = JSON.stringify(await exportAll());
      const backup = new File([text], `pawnquest-backup-${todayKey()}.json`, { type: "application/json" });
      // Phones get the share sheet, which never says what became of the file. Where a browser refuses it, the file is downloaded.
      let shared = isNative();
      if (shared) await shareFromApp(backup.name, text);
      else if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [backup] })) {
        shared = await navigator.share({ files: [backup] }).then(() => true, (e: Error) => { if (e.name === "AbortError") throw e; return false; });
      }
      if (!shared) {
        const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(backup), download: backup.name });
        document.body.append(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(a.href);
      }
      setStatus({ ok: true, text: shared ? "Backup handed over. Check that it has arrived." : "Backup saved." });
    } catch (e) {
      setStatus({ ok: false, text: (e as Error).name === "AbortError" ? "No backup made." : "Couldn't create a backup." });
    }
    setBusy(false);
  }
  async function pick(chosen: File) {
    setStatus(null);
    try {
      setAsking({ backup: JSON.parse(await chosen.text()) });
    } catch {
      setStatus({ ok: false, text: "That file isn't a Pawnquest backup." });
    }
  }
  async function replace(write: () => Promise<unknown>, done: string, failed: string) {
    setAsking(null);
    setBusy(true);
    try {
      await write();
      await saveCopy(); // at once, or the next start could bring the old progress back
      setStatus({ ok: true, text: done });
      setTimeout(() => location.reload(), 600);
    } catch (e) {
      setBusy(false);
      setStatus({ ok: false, text: e instanceof Error && e.message ? e.message : failed });
    }
  }

  return (
    <Sheet open={open} onClose={onClose} label="Settings" className="full">
      <div className="page !pb-10">
        <SheetHead title="Settings" onClose={onClose} />

        <Part title="The world">
          <div className="py-2">
            <p id="set-time" className="mb-1 text-soft">Time of day in the game</p>
            <Segments label="Time of day in the game" value={theme} onChange={setTheme} options={[{ value: "system", label: "Real time" }, { value: "light", label: "Day" }, { value: "dark", label: "Night" }]} />
          </div>
          <div className="py-2">
            <p className="mb-1 text-soft">Letters</p>
            <Segments label="Letters" value={font} onChange={setReadingFont} options={[{ value: "pixel", label: "Pixel" }, { value: "plain", label: "Plain" }]} />
          </div>
        </Part>

        <Part title="Sound and touch">
          <Switch on={soundOn} onChange={(on) => { setSoundOn(on); fx.correct(); }}>Sounds</Switch>
          <Slider of="sounds" value={volume} onChange={setVolume} onDone={fx.move} disabled={!soundOn} />
          <Switch on={musicOn} onChange={setMusicOn}>Music</Switch>
          <Slider of="music" value={musicVolume} onChange={setMusicVolume} disabled={!musicOn} />
          {!open || hapticsSupported() ? <Switch on={hapticsOn} onChange={(on) => { setHapticsOn(on); fx.correct(); }}>Vibration</Switch> : null}
        </Part>

        <Part title="In a match">
          <Switch on={warned} onChange={(on) => { fx.tap(); coach.set(on ? "on" : "off"); }}>Bea warns me before a slip</Switch>
        </Part>

        <Part title="Your hero's colour">
          <div role="radiogroup" aria-label="Your hero's colour" className="scroll-x -mx-3 gap-1 px-2 py-2">
            {PLAYER_COLORS.filter((c) => isColorOwned(c.id, owned)).map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={color === c.id} aria-label={c.label} className={`box shrink-0 px-1 pt-1 ${color === c.id ? "box-raised [--edge:#fff]" : ""}`} onClick={() => { fx.tap(); setPlayerColor(c.id); }}>
                <Hero form={form} color={c.id} mood={color === c.id ? "happy" : "idle"} />
              </button>
            ))}
          </div>
        </Part>

        <Part title="Your progress">
          <p className="py-2 text-soft">Everything you earn is kept on this device. A backup file brings it to another one.</p>
          <div className="evenly gap-2 pb-2">
            <Button small disabled={busy} onClick={save}><Sign name="share" />Export</Button>
            <Button small disabled={busy} onClick={() => file.current?.click()}><Sign name="download" />Import</Button>
          </div>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void pick(f); }} />
          {status ? <p role="status" className={`pb-2 ${status.ok ? "text-good" : "text-bad"}`}>{status.text}</p> : null}
        </Part>

        {!open || isNative() || matchMedia("(display-mode: standalone)").matches ? null : (
          <Part title="On your home screen">
            <ol className="list-inside list-decimal py-2 text-soft">
              <li>Open Pawnquest in Safari</li>
              <li>Tap Share, the square with the arrow</li>
              <li>Choose Add to Home Screen</li>
            </ol>
          </Part>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 text-soft">
          {[["/about", "About Pawnquest"], ["/privacy", "Privacy"]].map(([href, name]) => (
            <Link key={href} href={href} className="flex min-h-11 items-center underline underline-offset-4" onClick={() => { fx.tap(); onClose(); }}>{name}</Link>
          ))}
          <span>Version {APP_VERSION}</span>
        </div>
        <Button small tone="bad" className="mt-4 w-[calc(100%-2*var(--px))]" disabled={busy} onClick={() => setAsking("erase")}>Reset all progress</Button>
      </div>

      <Ask open={asking === "erase"} title="Erase everything?" yes="Erase everything" no="Keep my progress" onNo={() => setAsking(null)} onYes={() => replace(resetAll, "Everything is gone. The game starts again.", "Reset failed.")}>
        Lessons, puzzles, matches, coins and everything you own will be gone. Only a backup can bring them back.
      </Ask>
      <Ask open={asking !== null && asking !== "erase"} title="Replace your progress?" yes="Replace it" no="Keep what I have" onNo={() => setAsking(null)} onYes={() => { const { backup } = asking as { backup: unknown }; void replace(() => importAll(backup), "Your progress is back. The game starts again.", "Import failed."); }}>
        The backup takes the place of everything on this device.
      </Ask>
    </Sheet>
  );
}
