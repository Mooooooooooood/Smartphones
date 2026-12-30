import type { MoveRecord } from "@/domain/chess/types";

export interface Opponent {
  /** Also the name of the character in the art. */
  id: string;
  name: string;
  level: string;
  /** In hundreds, as measured by `npm run strength`: the steps in games between neighbours, the upper end against Stockfish. */
  rating: number;
  xpReward: number;
  /** Engine search depth (1–4). */
  depth: number;
  /** Engine weakening, 0 (near-random) → 1 (always best). */
  skill: number;
  /** The piece they speak of and love to move. */
  loves?: "r" | "n" | "b";
  /** Bea warns the player before a move that gives something away, and moves may be taken back. */
  coach?: true;
  /** The landscape they live in. */
  home: string;
  says: {
    hello: string;
    /** They give check, are in check, take something, lose something. */
    check: string;
    checked: string;
    took: string;
    lost: string;
    quiet: string[];
    /** Afterwards, by the player's result. */
    win: string;
    loss: string;
    draw: string;
  };
}

/** Six rivals, weakest first. */
export const OPPONENTS: Opponent[] = [
  {
    id: "pip",
    name: "Pip the Pawn",
    level: "Newcomer",
    rating: 100,
    xpReward: 18,
    depth: 1,
    skill: 0.05,
    coach: true,
    home: "world-meadow",
    says: {
      hello: "I just learned how the pieces move. Let's have fun.",
      check: "Check. Did I do that right?",
      checked: "Eek, my king. Where can he hide?",
      took: "I got one. Can I keep it?",
      lost: "Oh no, I needed that one.",
      quiet: ["Hm. Which one should I move?", "I like the squares in the middle.", "Your knights jump so far."],
      win: "You found the checkmate. Will you show me how?",
      loss: "I won? Let's play again, I'm sure you'll get me.",
      draw: "Nobody lost. I like this kind of game.",
    },
  },
  {
    id: "bramble",
    name: "Bramble the Rook",
    level: "Beginner",
    rating: 400,
    xpReward: 24,
    depth: 1,
    skill: 0.35,
    loves: "r",
    coach: true,
    home: "world-snow",
    says: {
      hello: "Slow and steady. I like a tidy board.",
      check: "Check. No hurry, take your time.",
      checked: "My king likes his quiet corner, you know.",
      took: "One less thing to tidy up.",
      lost: "Careful with that one, it was polished.",
      quiet: ["Rooks love an open file.", "Every piece in its place.", "I could stand here all day."],
      win: "Solid, steady, and better than me today.",
      loss: "Look through the game, then try me again.",
      draw: "Level to the last stone. Nicely held.",
    },
  },
  {
    id: "gallop",
    name: "Gallop the Knight",
    level: "Trickster",
    rating: 700,
    xpReward: 32,
    depth: 2,
    skill: 0.55,
    loves: "n",
    coach: true,
    home: "world-autumn",
    says: {
      hello: "I love a cheeky fork. Watch your queen.",
      check: "Check. Hop along, little king.",
      checked: "Whoa, my king is not used to running.",
      took: "Thank you, that was tasty.",
      lost: "Hey, I was riding that one.",
      quiet: ["I never walk straight. Too boring.", "Guess where I land next.", "One jump from trouble. Yours or mine?"],
      win: "You out-tricked me. How did you see that?",
      loss: "Caught you this time. Mind the forks.",
      draw: "A draw? We both jumped in circles.",
    },
  },
  {
    id: "vex",
    name: "Vex the Rival",
    level: "Challenger",
    rating: 1000,
    xpReward: 50,
    depth: 2,
    skill: 0.8,
    home: "stage-citadel",
    says: {
      hello: "You have climbed far. I don't give presents.",
      check: "Check. Run.",
      checked: "Bold. I noticed.",
      took: "Mine now.",
      lost: "You will wish you hadn't touched that.",
      quiet: ["Sit up straight. This is a duel.", "I am still waiting for your best move.", "Interesting. Go on."],
      win: "Well. That hasn't happened in a long while.",
      loss: "A real fight. Now find the move that cost you.",
      draw: "Nobody wins? We are not done, you and I.",
    },
  },
  {
    id: "sable",
    name: "Sable the Bishop",
    level: "Club player",
    rating: 1300,
    xpReward: 70,
    depth: 3,
    skill: 0.92,
    loves: "b",
    home: "world-forest",
    says: {
      hello: "The long diagonals are mine. Show me your plan.",
      check: "Check, softly.",
      checked: "Sharp eyes. My king steps aside.",
      took: "You left that one in my light.",
      lost: "I will miss that one tonight.",
      quiet: ["Look at the whole board, not at one corner.", "Some moves only make sense later.", "Listen. The board is talking."],
      win: "You saw deeper than I did. Elegant.",
      loss: "Look for the quiet move that turned it.",
      draw: "Balanced to the end. My respect.",
    },
  },
  {
    id: "onyx",
    name: "Onyx the King",
    level: "King of the peak",
    rating: 1800,
    xpReward: 100,
    depth: 4,
    skill: 1,
    home: "stage-crystal",
    says: {
      hello: "Few reach my board. Sit down.",
      check: "Check.",
      checked: "Hm. It has been a while.",
      took: "The crown collects.",
      lost: "Keep it. You will need it.",
      quiet: ["Patience is a weapon.", "Stone does not blink.", "Every move tells me who you are."],
      win: "Then the crown bows to you.",
      loss: "Come again. I will be here.",
      draw: "A draw with me is no small thing.",
    },
  },
];

export function opponentById(id: string | null | undefined): Opponent | undefined {
  return OPPONENTS.find((o) => o.id === id);
}

/** What a rival says and how they look, from the last two moves. Something new every third move when nothing happens. */
export function remark({ says }: Opponent, history: MoveRecord[], player: "w" | "b"): { line: string; mood: "idle" | "smug" | "shock" | "happy" | "sad" } {
  for (const m of [history.at(-1), history.at(-2)]) {
    if (!m) break;
    const mine = m.color === player;
    if (/[+#]$/.test(m.san)) return mine ? { line: says.checked, mood: "shock" } : { line: says.check, mood: "smug" };
    if (m.captured) return mine ? { line: says.lost, mood: "sad" } : { line: says.took, mood: "happy" };
  }
  const n = Math.floor(history.length / 6);
  return { line: n ? says.quiet[(n - 1) % says.quiet.length] : says.hello, mood: "idle" };
}
