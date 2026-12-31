import { world } from "./lesson";

/** The end of the game: few men, exact play. */
export const ENDGAMES = world(3, 80, [
  {
    id: "t3-king-activity", title: "Wake up your king", guide: "king",
    steps: [
      { kind: "talk", title: "Now I go myself", text: "The queens are gone, so nobody hunts the king any more. Now he is a strong piece: walk him to the middle and to the pawns." },
      { kind: "demo", ask: "No queens left, so the king walks to the middle.", fen: "8/pp3k2/8/8/8/8/PP3K2/8 w - - 0 1", line: ["f2e3", "f7e6", "e3d4"], note: "In the middle he reaches the pawns on both sides." },
      { kind: "move", ask: "Step towards the middle with your king.", fen: "4k3/pp3ppp/8/8/8/8/PP3PPP/4K3 w - - 0 1", line: ["e1e2"], also: ["e1d2"], no: "The pawns can wait. The king first, one row up.", why: "Every step of his counts now." },
      { kind: "trail", ask: "Your king reaches the star in 4 moves. Mind the black pieces.", fen: "8/p7/8/8/8/2pK4/8/4b3 w - - 0 1", stars: ["g3"], why: "The straight way isn't always free." },
    ],
  },
  {
    id: "t3-opposition", title: "The opposition", guide: "king",
    steps: [
      { kind: "talk", title: "Two kings, one square", text: "Kings never stand side by side. When one square lies between them, whoever has to move must give way." },
      { kind: "demo", ask: "One square lies between the kings, and Black has to move.", fen: "8/8/3k4/8/3K4/8/3P4/8 b - - 0 1", show: ["d5"], line: ["d6c6", "d4e5"], note: "He gave way, and your king walked past him. That is the opposition." },
      { kind: "win", only: true, ask: "Only one step wins. Face the other king.", fen: "8/3k4/8/4K3/1P6/8/8/8 w - - 0 1", why: "One square between the kings, and Black has to give way." },
      { kind: "win", only: true, ask: "Once more. Where does your king step?", fen: "2k5/8/1K6/2P5/8/8/8/8 w - - 0 1", why: "Again he has to go, and the pawn gets through." },
    ],
  },
  {
    id: "t3-square-rule", title: "The rule of the square", guide: "pawn",
    steps: [
      { kind: "talk", title: "Count, don't hope", text: "A pawn runs, a king runs after it. Count the steps of both to the last row, and you know who wins before you start." },
      { kind: "demo", ask: "Draw a square from the pawn to the last row.", fen: "8/8/8/8/7P/8/8/k6K w - - 0 1", show: ["h5", "h6", "h7", "h8", "g8", "f8", "e8", "d8", "d7", "d6", "d5", "d4", "e4", "f4", "g4"], note: "A king who can step into it catches the pawn. This one is too far away." },
      { kind: "pick", ask: "The pawn runs. White moves first. Does the black king catch it?", fen: "8/8/8/8/1P3k2/8/8/6K1 w - - 0 1", show: ["b8"], why: "The pawn needs 4 steps, the king 4. He takes it on the last row.", choices: [{ say: "He catches it" }, { say: "It gets through", no: "The pawn needs 4 steps. Count the king's steps to the same square." }] },
      { kind: "pick", ask: "The pawn runs. White moves first. Does the black king catch it?", fen: "8/8/8/7P/8/3k4/8/K7 w - - 0 1", show: ["h8"], why: "The pawn needs 3 steps, the king 5.", choices: [{ say: "He catches it", no: "The pawn needs 3 steps. Count the king's steps to the same square." }, { say: "It gets through" }] },
      { kind: "move", ask: "Black's pawn runs. Step into its square with your king.", fen: "8/8/2K5/7p/8/8/8/k7 w - - 0 1", line: ["c6d5"], no: "From there he comes too late. Count his steps to h1, and the pawn's.", why: "From d5 he needs 4 steps to h1, and so does the pawn. He takes it there." },
    ],
  },
  {
    id: "t3-king-pawn", title: "King and pawn", guide: "king",
    steps: [
      { kind: "talk", title: "The king goes first", text: "Your king clears the way, and the pawn follows. A pawn that runs ahead alone gets stuck." },
      { kind: "demo", ask: "The king steps in front, and Black has to make room.", fen: "3k4/8/4K3/4P3/8/8/8/8 w - - 0 1", line: ["e6f7", "d8d7", "e5e6", "d7d6", "e6e7"], note: "The king guards the last squares. Nobody can stop the pawn now." },
      { kind: "win", only: true, ask: "Which move keeps the win?", fen: "8/8/3k4/8/8/2K5/3P4/8 w - - 0 1", why: "The king goes first. Now the pawn gets through, whatever Black does." },
      { kind: "win", ask: "Bring the pawn home. Your king leads the way.", fen: "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1", why: "A new queen, and nobody can take her." },
    ],
  },
  {
    id: "t3-promotion", title: "Make a new queen", guide: "queen", theme: "promotion",
    steps: [
      { kind: "talk", title: "One pawn is enough", text: "With few pieces left, one pawn more often wins the game: it becomes a queen. So count the steps before you swap the last pieces." },
      { kind: "tap", ask: "White moves. One pawn can't be caught by the king. Tap it.", fen: "8/8/2k5/2P3P1/8/P7/8/6K1 w - - 0 1", squares: ["g5"], no: "The king gets there in time. Count the steps of the others.", why: "It needs 3 steps to the last row, and the king needs 4." },
      { kind: "demo", ask: "Three against three. The one in the middle goes first.", fen: "8/ppp5/8/PPP5/8/8/8/K5k1 w - - 0 1", line: ["b5b6", "a7b6", "c5c6", "b7c6", "a5a6"], note: "Two pawns given, and the third one can't be stopped any more." },
      { kind: "move", ask: "Black took with the other pawn. Which one do you give now?", fen: "8/pp6/1p6/P1P5/8/8/8/K5k1 w - - 0 1", line: ["a5a6"] },
    ],
  },
  {
    id: "t3-queen-mate", title: "Queen and king", guide: "queen", xpReward: 90,
    steps: [
      { kind: "talk", title: "Shut him in", text: "I can't do it alone. I shut the king in at the edge, then your king comes closer, and then I give checkmate." },
      { kind: "demo", ask: "First the queen shuts him in, then your king comes closer.", fen: "8/3k4/8/3K4/8/8/1Q6/8 w - - 0 1", line: ["b2b7", "d7e8", "d5e6", "e8d8", "b7b8"], note: "He could only go back and forth on the last row. Checkmate." },
      { kind: "move", ask: "Your king protects the queen. Give checkmate.", fen: "k7/8/1QK5/8/8/8/8/8 w - - 0 1", line: ["b6b7"] },
      { kind: "move", ask: "Careful, stalemate is near. Give checkmate.", fen: "7k/5K2/8/8/6Q1/8/8/8 w - - 0 1", line: ["g4g7"] },
    ],
  },
  {
    id: "t3-rook-mate", title: "Rook and king", guide: "rook", xpReward: 90,
    steps: [
      { kind: "talk", title: "Row by row", text: "The rook takes one row after the other away from him. When the kings face each other, it gives check from the side." },
      { kind: "demo", ask: "The kings face each other when Black walks into it.", fen: "6k1/R7/5K2/8/8/8/8/8 w - - 0 1", line: ["a7a8", "g8h7", "a8b8", "h7h6", "b8h8"], note: "The rook waited one move, and Black had to come closer. Checkmate." },
      { kind: "move", ask: "The kings face each other. Now the rook.", fen: "6k1/R7/6K1/8/8/8/8/8 w - - 0 1", line: ["a7a8"] },
      { kind: "win", ask: "Now shut him in, and give checkmate.", fen: "5k2/7R/4K3/8/8/8/8/8 w - - 0 1" },
    ],
  },
]);
