import { TIERS } from "@/content/academy";

/** Every tier of the Academy is a world of its own. The art has the same names. */
const ART = ["meadow", "forest", "autumn", "snow"];
export const WORLDS = TIERS.map((t, i) => ({ tier: t.tier, art: ART[i], name: t.title.split(" · ")[1], lessons: t.lessons, boss: t.boss }));
export const worldOf = (tier: number) => WORLDS[tier] ?? WORLDS[0];
