"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { canBuy, SHOP_ITEMS, SET_ITEMS, COLOR_ITEMS, CONSUMABLE_ITEMS, type ShopItem, type ShopKind } from "@/content/shop";
import { TITLE_ITEMS } from "@/content/titles";
import { useWardrobe, wear } from "@/lib/wardrobe";
import { useProfileStore } from "@/state/profileStore";
import { fx } from "@/lib/feedback";
import { Count, Hero, Icon, PieceSprite, Sign, type Kind } from "@/components/ui/art";
import { useHero } from "@/components/ui/bars";
import { Button, Segments, Sheet, SheetHead } from "@/components/ui/controls";

/** What everybody has from the start. */
const FREE: Partial<Record<ShopKind, ShopItem>> = {
  board: { id: "board-classic", kind: "board", refId: "classic", label: "Classic", price: 0 },
  set: { id: "pieces-classic", kind: "set", refId: "classic", label: "Ivory & Ebony", price: 0 },
  title: { id: "title-none", kind: "title", refId: "none", label: "Your rank", price: 0 },
};
const GOODS: Record<ShopKind, ShopItem[]> = { board: [FREE.board!, ...SHOP_ITEMS], set: [FREE.set!, ...SET_ITEMS], color: COLOR_ITEMS, consumable: CONSUMABLE_ITEMS, title: [FREE.title!, ...TITLE_ITEMS] };
const PICTURE: Record<string, string> = { hint: "bulb", skip: "arrow" };

/** A few squares with men on them: how a board and a set look together. */
export function Sample({ skin, set, white, black }: { skin: string; set: string; white: Kind[]; black: Kind[] }) {
  return (
    <span className="isolate grid pt-[calc(8*var(--px))]" style={{ gridTemplateColumns: `repeat(${white.length}, calc(24 * var(--px)))` }} aria-hidden>
      {[black, white].map((men, r) => men.map((kind, c) => (
        <span key={`${r}${c}`} className={`relative block h-[calc(24*var(--px))] a-board-${skin} [image-rendering:pixelated]`} style={{ backgroundPosition: `calc(${((r + c) % 2) * 4 + ((r + c * 3) % 4)} * -27 * var(--px)) 0`, zIndex: r } as CSSProperties}>
          <PieceSprite set={set} kind={kind} side={r ? "w" : "b"} className="absolute bottom-0 left-0" />
        </span>
      )))}
    </span>
  );
}

export default function ShopSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { coins, owned, consumables, buyItem, buyConsumable } = useProfileStore();
  const using = { ...useWardrobe(), consumable: "" };
  const { form } = useHero();
  const [kind, setKind] = useState<ShopKind>("board");
  const [picked, setPicked] = useState<ShopItem | null>(null);
  const [bought, setBought] = useState("");

  const item = picked?.kind === kind ? picked : null;
  const mine = (i: ShopItem) => i.price === 0 || Boolean(owned[i.id]);
  const put = (i: ShopItem) => { if (i.kind !== "consumable") wear[i.kind](i.refId); };
  const show = (k: ShopKind) => (item?.kind === k ? item.refId : using[k]);

  async function buy(i: ShopItem) {
    if (!(i.kind === "consumable" ? await buyConsumable(i.id, i.price, i.grant) : await buyItem(i.id, i.price))) return;
    fx.chest();
    put(i);
    setBought(`${i.label} is yours.`);
  }
  const inCapsules = GOODS[kind].filter((i) => i.price === Infinity && !mine(i)).length;
  const pick = (i: ShopItem) => { fx.tap(); setPicked(i); setBought(""); };

  return (
    <Sheet open={open} onClose={onClose} label="Shop" className="full">
      <div className="page flex min-h-dvh flex-col !pb-0">
        <SheetHead title="Shop" onClose={onClose}>
          <Count icon="coin" size={16} what={`${coins} coins`} className="gap-1 text-m">{coins.toLocaleString("en")}</Count>
        </SheetHead>

        <div className="box flex items-end justify-center gap-3 overflow-hidden bg-[#0d0920] px-2 pt-5 pb-3 max-[359px]:[--px:1.5px]">
          <Hero form={form} color={show("color")} mood={item?.kind === "color" ? "happy" : "idle"} />
          <Sample skin={show("board")} set={show("set")} white={["p", "q", "n", "r"]} black={["r", "b", "k", "p"]} />
        </div>

        <div className="mt-3">
          <Segments label="What to look at" value={kind} onChange={(k) => { setKind(k); setPicked(null); setBought(""); }} options={[{ value: "board", label: "Boards" }, { value: "set", label: "Pieces" }, { value: "color", label: "Heroes" }, { value: "title", label: "Titles" }, { value: "consumable", label: "Items" }]} />
        </div>

        <ul className={`mt-3 grid gap-2 ${kind === "title" || kind === "consumable" ? "" : "grid-cols-2 @min-[390px]:grid-cols-3 big:grid-cols-2"}`}>
          {GOODS[kind].filter((i) => i.price < Infinity || mine(i)).map((i) => {
            const chosen = item?.id === i.id;
            return (
              <li key={i.id} aria-label={i.label} className="flex">
                <button type="button" aria-pressed={chosen} className={`box flex w-full min-w-0 items-center gap-2 p-2 text-left ${chosen ? "box-raised [--edge:#fff]" : ""} ${i.kind === "title" || i.kind === "consumable" ? "min-h-14 big:flex-wrap" : "flex-col text-center"}`} onClick={() => pick(i)}>
                  {i.kind === "board" ? <Sample skin={i.refId} set={using.set} white={["n", "p"]} black={["p", "r"]} /> : null}
                  {i.kind === "set" ? <Sample skin={using.board} set={i.refId} white={["n", "q"]} black={["k", "p"]} /> : null}
                  {i.kind === "color" ? <Hero form={form} color={i.refId} mood={chosen ? "happy" : "idle"} /> : null}
                  {i.kind === "consumable" ? <Icon name={PICTURE[i.refId]} size={24} /> : null}
                  {i.kind === "title" ? <Icon name="medal" /> : null}
                  <span className="min-w-0 flex-1">
                    <span className="block">{i.label}</span>
                    {i.desc ? <span className="block text-soft">{i.desc}</span> : null}
                  </span>
                  <span className={`flex items-center gap-1 ${i.kind === "consumable" ? "flex-col items-end big:w-full" : i.kind === "title" ? "big:w-full big:justify-end" : ""}`}>
                    {i.kind !== "consumable" && mine(i) ? (
                      <span className="flex min-h-8 items-center gap-1 text-good"><Sign name="check" />{using[i.kind] === i.refId ? "In use" : "Yours"}</span>
                    ) : (
                      <span className="flex min-h-8 items-center gap-1"><Icon name="coin" />{i.price}</span>
                    )}
                    {i.kind === "consumable" ? <span className="text-soft">You have {consumables[i.id] ?? 0}</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {inCapsules ? <p className="my-3 text-center text-balance text-soft">{inCapsules} more {inCapsules === 1 ? "waits" : "wait"} in the capsule machine. It takes tokens, not coins.</p> : null}

        <div className="sticky bottom-0 z-10 mt-auto bg-page pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
          <p role="status" className="mb-1 min-h-6 text-center text-soft">{bought || (item ? "" : "Tap something to try it on")}</p>
          {!item ? null : item.kind !== "consumable" && mine(item) ? (
            <Button className="w-[calc(100%-2*var(--px))]" disabled={using[item.kind] === item.refId} onClick={() => put(item)}>{using[item.kind] === item.refId ? "In use" : "Use it"}</Button>
          ) : (
            <Button tone="gold" className="w-[calc(100%-2*var(--px))]" disabled={!canBuy(coins, item.kind === "consumable" ? {} : owned, item)} onClick={() => buy(item)}>
              {coins < item.price ? `${item.price - coins} coins to go` : <><Icon name="coin" />Buy for {item.price}</>}
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  );
}
