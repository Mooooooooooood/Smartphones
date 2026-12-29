import type { CSSProperties } from "react";

/**
 * Shared chessboard styling. Colours come from CSS variables (resolved inline)
 * so every board re-themes automatically: light pixel squares by day, moonlit
 * indigo squares at night. Tokens live in globals.css.
 */
export const BOARD_SQUARE_STYLES = {
  darkSquareStyle: { backgroundColor: "var(--board-dark)" },
  lightSquareStyle: { backgroundColor: "var(--board-light)" },
  darkSquareNotationStyle: { color: "var(--board-coord-on-dark)", fontFamily: "var(--font-display)", fontSize: "0.5rem" },
  lightSquareNotationStyle: { color: "var(--board-coord-on-light)", fontFamily: "var(--font-display)", fontSize: "0.5rem" },
} as const;

/** A ring between two dark lines, so that it shows on light and dark squares of every board skin. */
const ring = (colour: string): CSSProperties => ({ boxShadow: `inset 0 0 0 2px #0f172a, inset 0 0 0 5px ${colour}, inset 0 0 0 7px #0f172a` });

/**
 * Pixel-art square highlights shared by every board (move targets are square
 * "blips", captures get a chunky ring, etc.) so all boards feel cohesive.
 */
export const BOARD_HL: Record<string, CSSProperties> = {
  // centred square "move blip" instead of a soft circle
  moveDot: {
    backgroundImage: "linear-gradient(#7dd3fc, #7dd3fc), linear-gradient(#0f172a, #0f172a)",
    backgroundSize: "24% 24%, 36% 36%",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  },
  captureRing: ring("#fb7185"),
  selected: ring("#f7bd3f"),
  lastMove: { backgroundImage: "linear-gradient(rgba(247,189,63,0.45), rgba(247,189,63,0.45))" },
  check: ring("#fb7185"),
  correct: { backgroundImage: "linear-gradient(rgba(69,211,108,0.55), rgba(69,211,108,0.55))" },
  wrong: { backgroundImage: "linear-gradient(rgba(255,84,104,0.5), rgba(255,84,104,0.5))" },
  hint: ring("#7dd3fc"),
  demo: ring("#7dd3fc"),
};
