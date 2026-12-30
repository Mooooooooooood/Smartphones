/** Seven machines of ten capsules. A token opens one, tokens are earned by learning and winning, nothing comes twice. */
export const RANKS = ["pawn", "knight", "rook", "queen"] as const;
export type Rank = (typeof RANKS)[number];
export type PrizeKind = "title" | "color" | "burst" | "board" | "thing" | "sky" | "friend" | "set";

export interface Prize {
  /** Also its key among the things a player owns. */
  id: string;
  kind: PrizeKind;
  /** Its name in the art and in the lists of what can be worn. */
  ref: string;
  label: string;
  /** The piece on the capsule: the stronger, the rarer. */
  rank: Rank;
}
export interface Machine {
  id: string;
  label: string;
  /** The landscape its prizes stand in. */
  art: string;
  prizes: Prize[];
}

/** What the ten capsules of a machine hold. */
const MIX: [PrizeKind, Rank][] = [["title", "pawn"], ["color", "pawn"], ["burst", "pawn"], ["board", "pawn"], ["thing", "pawn"], ["thing", "knight"], ["sky", "knight"], ["friend", "knight"], ["set", "rook"], ["friend", "queen"]];
const idOf = (kind: PrizeKind, ref: string) => `${kind === "set" ? "pieces" : kind}-${ref}`;
const machine = (id: string, label: string, art: string, prizes: [ref: string, label: string][]): Machine => ({
  id, label, art,
  prizes: MIX.map(([kind, rank], i) => ({ id: idOf(kind, prizes[i][0]), kind, rank, ref: prizes[i][0], label: prizes[i][1] })),
});

export const MACHINES: Machine[] = [
  machine("meadow", "Meadow", "world-meadow", [["daisy-picker", "Daisy Picker"], ["rose", "Rose"], ["petals", "Petals"], ["picnic", "Picnic"], ["sunflowers", "Sunflowers"], ["beehive", "Beehive"], ["kite", "Kite"], ["chick", "Chick"], ["daisy", "Daisy"], ["hare", "Hare"]]),
  machine("forest", "Moonlit Forest", "world-forest", [["night-owl", "Night Owl"], ["moss", "Moss"], ["fireflies", "Fireflies"], ["mossy", "Mossy Stone"], ["mushroom", "Mushroom house"], ["campfire", "Campfire"], ["lanterns", "Paper lanterns"], ["hedgehog", "Hedgehog"], ["acorn", "Acorn"], ["fox", "Fox"]]),
  machine("autumn", "Autumn Hills", "world-autumn", [["leaf-jumper", "Leaf Jumper"], ["pumpkin", "Pumpkin"], ["leaves", "Leaves"], ["harvest", "Harvest"], ["pumpkins", "Pumpkins"], ["scarecrow", "Scarecrow"], ["balloon", "Hot-air balloon"], ["snail", "Snail"], ["maple", "Maple"], ["owl", "Owl"]]),
  machine("snow", "Snowy Peaks", "world-snow", [["snowball-champion", "Snowball Champion"], ["mint", "Mint"], ["snowflakes", "Snowflakes"], ["icing", "Icing"], ["snowman", "Snowman"], ["igloo", "Igloo"], ["cablecar", "Cable car"], ["penguin", "Penguin"], ["gingerbread", "Gingerbread"], ["bear", "Snow bear"]]),
  machine("fire", "Fire Mountains", "stage-citadel", [["dragon-tamer", "Dragon Tamer"], ["ash", "Ash"], ["sparks", "Sparks"], ["basalt", "Basalt"], ["forge", "Forge"], ["cauldron", "Cauldron"], ["airship", "Airship"], ["golem", "Stone golem"], ["volcano", "Volcano"], ["dragon", "Little dragon"]]),
  machine("crystal", "Crystal Valley", "stage-crystal", [["wish-maker", "Wish Maker"], ["orchid", "Orchid"], ["crystals", "Crystals"], ["quartz", "Quartz"], ["fountain", "Fountain"], ["well", "Wishing well"], ["island", "Floating island"], ["bat", "Bat"], ["wisteria", "Wisteria"], ["unicorn", "Unicorn"]]),
  machine("stars", "Starry Hills", "stage-stones", [["stargazer", "Stargazer"], ["silver", "Silver"], ["stars", "Stars"], ["midnight", "Midnight"], ["telescope", "Telescope"], ["statue", "Golden knight"], ["comet", "Comet"], ["mouse", "Mouse"], ["starlight", "Starlight"], ["cat", "Black cat"]]),
];
export const PRIZES = MACHINES.flatMap((m) => m.prizes);
