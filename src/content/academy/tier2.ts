import { START, world } from "./lesson";

/** Where the pieces belong, when there is nothing to take. */
export const STRATEGY = world(2, 70, [
  {
    id: "t2-center", title: "The centre", guide: "knight",
    steps: [
      { kind: "talk", title: "Four squares matter most", text: "Every game starts with a fight for the middle: d4, e4, d5 and e5. From there I reach both sides in one jump or two." },
      { kind: "demo", ask: "White steps into the middle, and Black answers.", fen: START, show: ["d4", "e4", "d5", "e5"], line: ["e2e4", "e7e5", "g1f3"], note: "The knight attacks e5. Pieces fight for the centre, too." },
      { kind: "move", ask: "Send a pawn into the centre, two steps.", fen: START, line: ["e2e4"], also: ["d2d4"], no: (uci) => ({ text: /^[de]2/.test(uci) ? "The right pawn, but let it take two steps." : "Take the pawn in front of your king or your queen." }), why: "It takes space and opens the way for your pieces." },
      { kind: "tap", all: true, ask: "Tap all your pieces that attack e5. There are 2.", fen: "rnbqkbnr/ppp2ppp/3p4/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3", show: ["e5"], squares: ["d4", "f3"], no: "That one doesn't reach e5.", why: "Two attackers, one protector: Black has to do something." },
    ],
  },
  {
    id: "t2-develop", title: "Bring out your pieces", guide: "bishop",
    steps: [
      { kind: "talk", title: "Nobody wins alone", text: "First knights and bishops, then the king to safety. Don't move one piece twice while the others are still asleep." },
      { kind: "demo", ask: "Every move brings somebody new into the game.", fen: START, line: ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"], note: "Three moves, and White is ready to castle." },
      { kind: "move", ask: "Bring out a knight, towards the centre.", fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", last: "e7e5", line: ["g1f3"], also: ["b1c3"], no: (uci) => ({ text: /[ah]3$/.test(uci) && !/^[ah]/.test(uci) ? "At the edge a knight reaches only half as many squares." : uci === "g1e2" ? "There it stands in the way of your bishop and your queen." : "First a knight. It jumps over the pawns." }), why: "From there it reaches eight squares, two of them in the centre." },
      { kind: "move", ask: "Now the bishop. Send it far out on its open line.", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", last: "b8c6", line: ["f1c4"], also: ["f1b5"], no: "The bishop on f1 has an open line. Go as far as it is safe.", why: "It is out, and the way is free for castling." },
    ],
  },
  {
    id: "t2-castle-early", title: "Castle early", guide: "rook",
    steps: [
      { kind: "talk", title: "A king needs a house", text: "In the middle he stands in the wind, and in everybody's way. Castle within ten moves, and leave the pawns in front of him alone." },
      { kind: "tap", all: true, ask: "What stands between your king and the rook on h1? Tap it all.", fen: START, squares: ["f1", "g1"], no: "That one isn't in the way.", why: "Both have to move out before you can castle." },
      { kind: "move", ask: "The bishop is still in the way. Bring it out.", fen: "r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 4 4", last: "g8f6", line: ["f1b5"], also: ["f1c4", "f1d3", "f1e2"], no: "First the bishop: it stands between king and rook.", why: "Now nothing stands between king and rook." },
      { kind: "move", ask: "The way is free. Castle now.", fen: "r1bqk2r/pppp1ppp/2n2n2/1B2p3/1b2P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5", last: "f8b4", line: ["e1g1"], no: "Castling is a king's move: two squares towards the rook.", why: "The king is safe, and the rook joins the game." },
    ],
  },
  {
    id: "t2-open-files", title: "Open files", guide: "rook",
    steps: [
      { kind: "talk", title: "A road without pawns", text: "A file with no pawn on it is open. A rook there looks right into the other camp. I could stand there all day." },
      { kind: "tap", ask: "Which file is open? Tap any square of it.", fen: "r5k1/ppp2pp1/7p/3p4/3P4/7P/PPP2PP1/R5K1 w - - 0 1", squares: ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"], no: (s) => `There is a pawn on the ${s[0]}-file. An open one has none.`, why: "Not a single pawn stands on the e-file." },
      { kind: "move", ask: "Put your rook on the open file.", fen: "r5k1/ppp2pp1/7p/3p4/3P4/7P/PPP2PP1/R5K1 w - - 0 1", line: ["a1e1"], no: "The e-file is the open one. Your rook belongs there.", why: "From here the rook looks right into the other camp." },
      { kind: "move", ask: "Go on to row 7, behind Black's pawns.", fen: "r5k1/ppp2pp1/7p/3p4/3P4/7P/PPP2PP1/4R1K1 w - - 0 1", line: ["e1e7"], no: "All the way up the open file, to row 7.", why: "There the rook attacks pawns that can't protect each other." },
    ],
  },
  {
    id: "t2-active-bishops", title: "Active bishops", guide: "bishop",
    steps: [
      { kind: "talk", title: "A window or a wall", text: "A bishop behind its own pawns sees nothing. Put your pawns on the other colour, and its lines stay open." },
      { kind: "tap", ask: "Which of your bishops can go to more squares? Tap it.", fen: "6k1/pp3ppp/3p4/8/4P3/3PB3/PPP1BPPP/6K1 w - - 0 1", squares: ["e3"], no: (s) => (s === "e2" ? "Its own pawn on d3 shuts it in. Count the squares of the other one." : "Your bishops, please. Count where each of them can go."), why: "Your pawns on d3 and e4 stand on light squares, and this bishop walks on dark ones." },
      { kind: "move", ask: "Your bishop on c1 still has an open line. Bring it out.", fen: "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2", last: "d7d5", line: ["c1f4"], also: ["c1g5"], no: (uci) => ({ text: uci.startsWith("c1") ? "Further out, to f4 or g5: there it stands in front of the pawns." : "That can wait. First the bishop, before a pawn on e3 shuts it in." }), why: "Now your pawns can go to e3 and c3, and the bishop is outside." },
      { kind: "pick", ask: "Your bishop walks on light squares. Where do your pawns belong?", fen: "6k1/8/8/8/8/3P1P2/4B3/6K1 w - - 0 1", show: ["e2"], why: "Then they never stand in its way.", choices: [{ say: "On dark squares" }, { say: "On light squares", no: "There they stand in its way, like d3 and f3 here." }] },
    ],
  },
  {
    id: "t2-pawn-structure", title: "Healthy pawns", guide: "pawn",
    steps: [
      { kind: "talk", title: "We stand together", text: "We protect each other diagonally, one step ahead. A pawn with no friend on the next file is isolated. Two on one file are doubled. Both are weak." },
      { kind: "demo", ask: "This pawn has no friend on the next files.", fen: "4k3/pp3ppp/8/3p4/8/8/PP3PPP/4K3 w - - 0 1", show: ["d5"], note: "It is isolated: only pieces can protect it." },
      { kind: "tap", ask: "Two white pawns are doubled. Tap one of them.", fen: "4k3/ppp2ppp/8/8/8/2P5/P1P2PPP/4K3 w - - 0 1", squares: ["c2", "c3"], no: (s) => (/^[abfgh]2$/.test(s) ? "That one is the only white pawn on its file." : "Look at the white pawns. Where do two stand on one file?"), why: "They stand on one file and can't protect each other." },
      { kind: "demo", ask: "No black pawn can stop this one or take it.", fen: "4k3/pp4pp/8/3P4/8/8/PP4PP/4K3 w - - 0 1", show: ["d5", "d6", "d7", "d8"], note: "It is a passed pawn, and it dreams of a crown. Push it when it is safe." },
      { kind: "tap", ask: "One white pawn is a passed pawn. Tap it.", fen: "4k3/1p3pp1/8/8/P3P3/8/3P2P1/4K3 w - - 0 1", squares: ["d2"], no: (s) => (["a4", "e4", "g2"].includes(s) ? "A black pawn can still stop that one, or take it on the way." : "One of your own pawns, please, the white ones."), why: "Black has no pawn on the c-file, the d-file or the e-file." },
    ],
  },
  {
    id: "t2-outposts", title: "Knights on outposts", guide: "knight",
    steps: [
      { kind: "talk", title: "A safe place far ahead", text: "An outpost lies in the other half. Your pawn protects it, and no black pawn can chase you away. I could live there." },
      { kind: "demo", ask: "White's pawn protects e5, and no black pawn can attack it.", fen: "rnbq1rk1/pp4pp/2pbpn2/3p1p2/2PP4/5NP1/PP2PPBP/RNBQ1RK1 w - - 0 8", show: ["e5"], line: ["f3e5"], note: "From here the knight looks deep into Black's camp." },
      { kind: "tap", ask: "Where is an outpost on the fifth or sixth row? Tap it.", fen: "6k1/pp4pp/4p3/3p1p2/3P1P2/2P1P3/PP4PP/6K1 w - - 0 1", squares: ["e5"], no: "Your pawn must protect it, and no black pawn may attack it later.", why: "Two pawns protect it, and Black's pawns beside it have already gone past." },
      { kind: "move", ask: "Bring your knight closer to the outpost on e5.", fen: "6k1/pp4pp/4p3/3p1p2/3P1P2/2P1P3/PP1N2PP/6K1 w - - 0 1", show: ["e5"], line: ["d2f3"], no: "One jump, and from there the next one lands on e5.", why: "One more jump, and it stands there for good." },
    ],
  },
]);
