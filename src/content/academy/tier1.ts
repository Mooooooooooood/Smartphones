import { world } from "./lesson";

/** Winning material. `npm run check:answers` asks Stockfish about every line, Black's answers included. */
export const TACTICS = world(1, 60, [
  {
    id: "t1-piece-values", title: "What pieces are worth", guide: "queen", theme: "hanging-piece",
    steps: [
      { kind: "talk", title: "Everything has its price", text: "Before you take, count what you get and what you give. I am worth nine, so think twice before you swap me." },
      { kind: "demo", ask: "Pawn 1, knight 3, bishop 3, rook 5, queen 9.", fen: "8/8/8/8/1PNBRQ2/8/8/8 w - - 0 1", note: "The king has no price: without him the game is over." },
      { kind: "tap", ask: "Which black piece is worth the most points? Tap it.", fen: "4k3/8/2n5/3q4/5r2/8/8/4K3 w - - 0 1", squares: ["d5"], no: (s) => (s === "e8" ? "The king has no price. Which of the others?" : "Three, five or nine: which piece has the nine?"), why: "Nine points, nearly as much as two rooks." },
      { kind: "pick", ask: "The bishop takes the rook, the pawn takes back. How is that for White?", fen: "4k3/8/4p3/3r4/8/8/6B1/4K3 w - - 0 1", show: ["g2", "d5"], why: "White gets 5 points and gives 3.", choices: [{ say: "Good" }, { say: "Bad", no: "A rook has 5 points, a bishop 3." }, { say: "Even", no: "A rook has 5 points, a bishop 3." }] },
      { kind: "pick", ask: "The queen takes a pawn, the other takes back. How is that for White?", fen: "4k3/8/4p3/3p4/8/8/6Q1/4K3 w - - 0 1", show: ["g2", "d5"], why: "White gets 1 point and gives 9.", choices: [{ say: "Good", no: "A pawn has 1 point. And the queen?" }, { say: "Bad" }, { say: "Even", no: "A pawn has 1 point. And the queen?" }] },
    ],
  },
  {
    id: "t1-hanging-pieces", title: "Free pieces", guide: "knight", theme: "hanging-piece",
    steps: [
      { kind: "talk", title: "Nobody is watching it", text: "A piece that no friend protects is free: take it, and nobody takes back. I look for one before every move. So do they." },
      { kind: "demo", ask: "No black piece protects the bishop.", fen: "4k3/pp3ppp/8/3b4/8/4N3/PP3PPP/4K3 w - - 0 1", line: ["e3d5"], note: "Three points for nothing." },
      { kind: "tap", ask: "One of Black's pieces has no protection. Tap it.", fen: "r2r2k1/5ppp/5n2/8/1b6/2N5/5PPP/3RR1K1 w - - 0 1", squares: ["b4"], no: "Somebody protects that one. Which piece is all alone?", why: "Nothing would take back on b4." },
      { kind: "move", ask: "You can take two pieces. Only one of them is free.", fen: "4k3/3b4/8/8/2n5/8/8/3RKB2 w - - 0 1", line: ["f1c4"], why: "The king protects the bishop. Nobody protected the knight." },
    ],
  },
  {
    id: "t1-forks", title: "Forks", guide: "knight", theme: "fork",
    steps: [
      { kind: "talk", title: "Two at once", text: "One piece attacks two others. Usually only one of them can run, and you take the other. My favourite trick." },
      { kind: "demo", ask: "One jump, and the knight attacks king and queen.", fen: "4k3/pp5p/8/3q4/6N1/8/PP4PP/4K3 w - - 0 1", line: ["g4f6", "e8e7", "f6d5"], note: "The king had to move, so the queen was lost." },
      { kind: "move", ask: "Your turn. Attack the king and the rook with one jump.", fen: "8/8/4kp2/8/N7/1r4P1/6K1/8 w - - 0 1", show: ["e6", "b3"], line: ["a4c5", "e6e5", "c5b3"] },
      { kind: "move", ask: "A pawn can do it, too. Attack the king and the rook.", fen: "8/5r1k/8/6PP/5PK1/8/8/8 w - - 0 1", line: ["g5g6", "h7h8", "g6f7"] },
      { kind: "move", ask: "The queen sees eight ways at once. Attack king and rook.", fen: "1k6/pp6/6Q1/3r4/3n3P/P2B4/KPP3P1/4q3 w - - 0 1", line: ["g6g8", "b8c7", "g8d5"] },
    ],
  },
  {
    id: "t1-pins", title: "Pins", guide: "rook", theme: "pin",
    steps: [
      { kind: "talk", title: "Stuck to the king", text: "A piece that shields its king may not leave the line: it is pinned. It can only move along that line, and take the piece that pins it." },
      { kind: "demo", ask: "The knight shields its king from the rook.", fen: "4k3/4n3/3P4/8/8/8/8/4R1K1 w - - 0 1", show: ["e7", "e8"], line: ["d6e7"], note: "It couldn't run away, so the pawn took it." },
      { kind: "tap", ask: "One of Black's pieces is pinned to its king. Tap it.", fen: "r1bqk2r/ppp2ppp/2np1n2/1B2p3/4P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 6", squares: ["c6"], no: "That one may go. Which of your pieces looks at the black king?", why: "If the knight left, your bishop would attack the king." },
      { kind: "move", ask: "The rook stands on a line with its king. Pin it.", fen: "8/5k2/2B1r3/p1K3p1/P7/1PP5/8/8 w - - 0 1", show: ["e6", "f7"], line: ["c6d5", "f7e7", "d5e6"] },
      { kind: "move", ask: "You are in check. Step in between, and pin the queen.", fen: "8/p2p1k1p/1p2p3/8/5q2/4R3/5KR1/8 w - - 0 1", line: ["e3f3", "f4f3", "f2f3"] },
    ],
  },
  {
    id: "t1-skewers", title: "Skewers", guide: "queen", theme: "skewer",
    steps: [
      { kind: "talk", title: "The big one stands in front", text: "Attack a piece that has another one behind it. It steps aside, and you take what it was hiding." },
      { kind: "demo", ask: "The king stands in front of his queen.", fen: "3q4/8/8/8/3k4/8/8/R5K1 w - - 0 1", line: ["a1d1", "d4c5", "d1d8"], note: "He had to go, and there she was." },
      { kind: "move", ask: "The king stands in front of his rook. Attack him.", fen: "7R/5p2/1r3k2/8/5K2/8/8/8 w - - 0 1", show: ["f6", "b6"], line: ["h8h6", "f6e7", "h6b6"] },
      { kind: "move", ask: "What stands behind the king? Attack along that line.", fen: "8/7R/8/8/3k4/8/5K2/3q4 w - - 0 1", line: ["h7d7", "d4c4", "d7d1"] },
      { kind: "move", ask: "Now with a queen. Find the line with two targets.", fen: "2Q5/K7/6p1/7k/8/8/8/7q w - - 0 1", line: ["c8h8", "h5g5", "h8h1"] },
    ],
  },
  {
    id: "t1-discovered-attacks", title: "Discovered attacks", guide: "knight", theme: "discovered-attack",
    steps: [
      { kind: "talk", title: "Step aside", text: "One piece moves away, and the one behind it attacks. If the first one attacks as well, that makes two threats in one move." },
      { kind: "demo", ask: "The knight steps aside, and the rook gives check.", fen: "4k3/8/8/8/q3N3/8/8/4R1K1 w - - 0 1", line: ["e4c5", "e8d8", "c5a4"], note: "Black had to save his king, so the knight took the queen." },
      { kind: "move", ask: "Open the line for your rook, and attack the queen.", fen: "8/8/5q2/7p/3RP2k/3K4/8/8 w - - 0 1", show: ["h4", "f6"], line: ["e4e5", "h4g5", "e5f6"] },
      { kind: "move", ask: "The bishop stands in your rook's way. Step aside with check.", fen: "3r2k1/5p1p/2P3p1/2rB4/8/4P2P/5PP1/3R2K1 w - - 0 1", line: ["d5f7", "g8f7", "d1d8"] },
    ],
  },
  {
    id: "t1-removing-the-defender", title: "Remove the protector", guide: "rook", theme: "remove-defender",
    steps: [
      { kind: "talk", title: "Pull out one stone", text: "Has a piece only one protector? Take him or chase him away. Then the wall comes down." },
      { kind: "demo", ask: "The knight protects the bishop, so White takes the knight.", fen: "6k1/1p6/2n5/1B2b3/8/8/8/4R1K1 w - - 0 1", line: ["b5c6", "b7c6", "e1e5"], note: "Now nobody protected the bishop any more." },
      { kind: "move", ask: "You want to give checkmate on h7. Which piece prevents it? Take it.", fen: "5rk1/4qppp/5n2/6B1/8/3Q3P/2B2PP1/6K1 w - - 0 1", line: ["g5f6", "g7f6", "d3h7"] },
      { kind: "move", ask: "Or chase him away. Who protects the knight on e7?", fen: "3r4/2R1np2/4pk2/1B6/5PP1/6K1/8/8 w - - 0 1", line: ["g4g5", "f6g7", "c7e7"] },
    ],
  },
  {
    id: "t1-mate-in-one", title: "Mate in one", guide: "king", theme: "mate-in-1",
    steps: [
      { kind: "talk", title: "Pictures to remember", text: "Mate is short for checkmate. It often looks the same: know the pictures, and you see it coming, for you and against you." },
      { kind: "move", ask: "The last row: the king is shut in behind his pawns.", fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", line: ["a1a8"] },
      { kind: "move", ask: "The helper: your king protects the queen.", fen: "6k1/1Q6/5K2/8/8/8/8/8 w - - 0 1", line: ["b7g7"] },
      { kind: "move", ask: "The two rooks: one guards row 7, the other gives check.", fen: "6k1/R7/1R6/8/8/8/8/6K1 w - - 0 1", line: ["b6b8"] },
      { kind: "move", ask: "The smothered king: he can't take a single step.", fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1", line: ["g5f7"] },
      { kind: "move", ask: "And one from a real game. The smallest piece does it.", fen: "3r4/8/2R5/4pkp1/3p4/1P3KP1/7P/8 w - - 0 1", line: ["g3g4"] },
    ],
  },
]);
