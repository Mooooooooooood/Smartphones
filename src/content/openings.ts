import type { BuddyPiece } from "@/lib/playerIdentity";

/**
 * Opening repertoires for the Opening Trainer. Each opening is authored as a set
 * of variation `lines` in SAN (canonical, so the trainer derives moves via
 * chess.js — no hand-written UCI to get wrong). The learner plays one colour;
 * the other side's book replies auto-play, and where the opponent has more than
 * one sound try, the line BRANCHES so the learner drills every reply over time.
 *
 * Lines share a common prefix and are merged into a move TREE at load. A test
 * re-verifies every path is legal and that the learner's moves are not blunders.
 */
export interface OpeningMove {
  san: string;
  /** Shown when this move is reached (teaching note, required on learner moves). */
  note?: string;
}

/** A node in the merged move tree: a move plus the replies that can follow it. */
export interface OpeningNode extends OpeningMove {
  replies: OpeningNode[];
}

interface OpeningSpec {
  id: string;
  name: string;
  /** The colour the learner plays. */
  side: "white" | "black";
  /** The plan in one sentence, said at the end. */
  idea: string;
  guide: BuddyPiece;
  /** Authored variations, each a full line from the start (alternating colours). */
  lines: OpeningMove[][];
}

export interface Opening extends OpeningSpec {
  /** Variation lines merged into a tree (root = candidate first moves). */
  tree: OpeningNode[];
}

/** Merge a set of SAN lines that share prefixes into one move tree. */
export function buildOpeningTree(lines: OpeningMove[][]): OpeningNode[] {
  const roots: OpeningNode[] = [];
  for (const line of lines) {
    let level = roots;
    for (const mv of line) {
      let node = level.find((n) => n.san === mv.san);
      if (!node) {
        node = { san: mv.san, note: mv.note, replies: [] };
        level.push(node);
      } else if (!node.note && mv.note) {
        node.note = mv.note;
      }
      level = node.replies;
    }
  }
  return roots;
}

const SPECS: OpeningSpec[] = [
  {
    id: "italian",
    name: "Italian Game",
    side: "white",
    idea: "The bishop on c4 looks at f7. Hold the centre, then castle.",
    guide: "knight",
    lines: [
      // Black's bishop comes out.
      [
        { san: "e4", note: "A pawn in the centre. Your bishop and your queen can come out." },
        { san: "e5" },
        { san: "Nf3", note: "The knight comes out and attacks the pawn on e5." },
        { san: "Nc6" },
        { san: "Bc4", note: "The bishop looks at f7. Only the king protects that pawn." },
        { san: "Bc5" },
        { san: "c3", note: "This pawn keeps Black's pieces out of d4." },
        { san: "Nf6" },
        { san: "d3", note: "This pawn protects e4 and lets the other bishop out." },
        { san: "d6" },
        { san: "O-O", note: "Your king goes to safety, and the rook joins the game." },
        { san: "O-O" },
      ],
      // Black's knight attacks e4.
      [
        { san: "e4" },
        { san: "e5" },
        { san: "Nf3" },
        { san: "Nc6" },
        { san: "Bc4" },
        { san: "Nf6" },
        { san: "d3", note: "Black attacks e4. This pawn protects it." },
        { san: "Bc5" },
        { san: "O-O", note: "Your king goes to safety, and the rook joins the game." },
        { san: "O-O" },
      ],
    ],
  },
  {
    id: "london",
    name: "London System",
    side: "white",
    idea: "The same start every game: bishop to f4, then the pawn to e3 behind it.",
    guide: "bishop",
    lines: [
      // Black develops first.
      [
        { san: "d4", note: "A pawn in the centre, and the bishop on c1 can come out." },
        { san: "d5" },
        { san: "Bf4", note: "The bishop comes out first. A pawn on e3 would shut it in." },
        { san: "Nf6" },
        { san: "e3", note: "This pawn protects d4 and lets the other bishop out." },
        { san: "e6" },
        { san: "Nf3", note: "The knight comes out and protects d4, too." },
        { san: "Bd6" },
        { san: "Bg3", note: "Black wants to trade. Here the h-pawn takes back and frees your rook." },
        { san: "O-O" },
        { san: "Bd3", note: "This bishop looks at h7, right beside Black's king." },
        { san: "Nc6" },
      ],
      // Black attacks the centre at once.
      [
        { san: "d4" },
        { san: "d5" },
        { san: "Bf4" },
        { san: "c5" },
        { san: "e3", note: "Black attacks d4. This pawn protects it." },
        { san: "Nc6" },
        { san: "c3", note: "The knight attacks d4 as well. One more pawn protects it." },
        { san: "Nf6" },
        { san: "Nf3", note: "The knight comes out and protects d4, too." },
        { san: "e6" },
      ],
    ],
  },
  {
    id: "scandinavian",
    name: "Scandinavian Defence",
    side: "black",
    idea: "Attack e4 at once. The queen comes out early, then goes to safety.",
    guide: "queen",
    lines: [
      // White takes.
      [
        { san: "e4" },
        { san: "d5", note: "Attack the pawn on e4 at once." },
        { san: "exd5" },
        { san: "Qxd5", note: "The queen takes back. She is out early, so look out for attacks." },
        { san: "Nc3" },
        { san: "Qa5", note: "The knight attacks your queen. On a5 nothing reaches her." },
        { san: "d4" },
        { san: "Nf6", note: "The knight comes out, towards the centre." },
        { san: "Nf3" },
        { san: "c6", note: "This pawn opens a way home for the queen." },
        { san: "Bc4" },
        { san: "Bf5", note: "The bishop comes out before a pawn on e6 shuts it in." },
      ],
      // White protects the pawn.
      [
        { san: "e4" },
        { san: "d5" },
        { san: "Nc3" },
        { san: "dxe4", note: "Take the pawn. The knight takes back, and you can attack it." },
        { san: "Nxe4" },
        { san: "Bf5", note: "The bishop comes out and attacks the knight on e4." },
        { san: "Ng3" },
        { san: "Bg6", note: "The knight attacks your bishop. On g6 two pawns protect it." },
      ],
    ],
  },
  {
    id: "ruy-lopez",
    name: "Ruy Lopez",
    side: "white",
    idea: "Attack the knight on c6, step back when chased, then castle.",
    guide: "bishop",
    lines: [
      [
        { san: "e4", note: "A pawn in the centre. Your bishop and your queen can come out." },
        { san: "e5" },
        { san: "Nf3", note: "The knight comes out and attacks the pawn on e5." },
        { san: "Nc6" },
        { san: "Bb5", note: "The bishop attacks the knight that protects e5." },
        { san: "a6" },
        { san: "Ba4", note: "A pawn attacks your bishop. Step back and keep looking at c6." },
        { san: "Nf6" },
        { san: "O-O", note: "Your king goes to safety, and the rook joins the game." },
        { san: "Be7" },
        { san: "Re1", note: "The rook comes to the middle and protects e4." },
        { san: "b5" },
        { san: "Bb3", note: "Attacked again. From b3 your bishop looks at f7." },
        { san: "d6" },
      ],
    ],
  },
  {
    id: "queens-gambit",
    name: "Queen's Gambit",
    side: "white",
    idea: "Offer the c-pawn, attack d5 again and again, keep the centre.",
    guide: "queen",
    lines: [
      // Black leaves the pawn alone.
      [
        { san: "d4", note: "A pawn in the centre, and the bishop on c1 can come out." },
        { san: "d5" },
        { san: "c4", note: "Offer this pawn. If Black takes it, the centre is yours." },
        { san: "e6" },
        { san: "Nc3", note: "The knight comes out and attacks d5 a second time." },
        { san: "Nf6" },
        { san: "Bg5", note: "If the knight on f6 moves, your bishop can take the queen behind it." },
        { san: "Be7" },
        { san: "e3", note: "This pawn protects d4 and lets the other bishop out." },
        { san: "O-O" },
        { san: "Nf3", note: "The knight comes out. One more piece, and you can castle." },
      ],
      // Black takes it, and the bishop wins it back.
      [
        { san: "d4" },
        { san: "d5" },
        { san: "c4" },
        { san: "dxc4" },
        { san: "e3", note: "Now your bishop attacks the pawn on c4." },
        { san: "Nf6" },
        { san: "Bxc4", note: "You have the pawn back, and your bishop is out." },
        { san: "e6" },
        { san: "Nf3", note: "The knight comes out, and now you can castle." },
      ],
    ],
  },
  {
    id: "caro-kann",
    name: "Caro-Kann Defence",
    side: "black",
    idea: "The pawn on c6 holds d5. The bishop comes out before e6.",
    guide: "rook",
    lines: [
      // White protects e4.
      [
        { san: "e4" },
        { san: "c6", note: "This pawn will protect the next one, on d5." },
        { san: "d4" },
        { san: "d5", note: "Attack e4. If White takes, your c-pawn takes back." },
        { san: "Nc3" },
        { san: "dxe4", note: "Take the pawn. The knight takes back, and you can attack it." },
        { san: "Nxe4" },
        { san: "Bf5", note: "The bishop comes out and attacks the knight on e4." },
        { san: "Ng3" },
        { san: "Bg6", note: "The knight attacks your bishop. On g6 two pawns protect it." },
      ],
      // White goes past.
      [
        { san: "e4" },
        { san: "c6" },
        { san: "d4" },
        { san: "d5" },
        { san: "e5" },
        { san: "Bf5", note: "The bishop comes out before a pawn on e6 shuts it in." },
        { san: "Nf3" },
        { san: "e6", note: "This pawn protects d5 and lets the other bishop out." },
      ],
    ],
  },
];

export const OPENINGS: Opening[] = SPECS.map((s) => ({ ...s, tree: buildOpeningTree(s.lines) }));

export function openingById(id: string): Opening | undefined {
  return OPENINGS.find((o) => o.id === id);
}

/** Whose move it is at `ply` (0-based): White on even plies, Black on odd. */
export function moverAt(ply: number): "white" | "black" {
  return ply % 2 === 0 ? "white" : "black";
}

/** Is it the learner's turn to move at `ply`? */
export function isLearnerTurn(opening: Opening, ply: number): boolean {
  return moverAt(ply) === opening.side;
}

/** The candidate moves at a given node path (root when the path is empty). */
export function candidatesAt(opening: Opening, path: OpeningNode[]): OpeningNode[] {
  return path.length === 0 ? opening.tree : path[path.length - 1].replies;
}

/** Every root-to-leaf variation as a list of moves (used by tests + rep counts). */
export function enumeratePaths(tree: OpeningNode[]): OpeningMove[][] {
  const paths: OpeningMove[][] = [];
  const walk = (node: OpeningNode, prefix: OpeningMove[]) => {
    const here = [...prefix, { san: node.san, note: node.note }];
    if (node.replies.length === 0) paths.push(here);
    else for (const r of node.replies) walk(r, here);
  };
  for (const root of tree) walk(root, []);
  return paths;
}

/** How many distinct variations an opening contains (≥1). */
export function variationCount(opening: Opening): number {
  return enumeratePaths(opening.tree).length;
}
