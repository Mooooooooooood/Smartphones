import { blend, box, lathe, sphere, stick, union } from "./sdf.mjs";
import { draw } from "./objects.mjs";

// What a lesson becomes on the map: camp, hut, house and tower, in a box of 30 units.
const m = (ramp, shape) => ({ ramp, shape });
/** Walls up into the gable, and the roof that lies on them. The gable looks at the viewer; `w` and `d` are half the width and the depth. */
function house(x0, z0, w, d, eaves, top) {
  const L = Math.hypot(top - eaves, w), plane = (x, y) => (Math.abs(x - x0) * (top - eaves) + (y - top) * w) / L;
  return [
    (x, y, z) => Math.max(plane(x, y) + 0.4, Math.abs(x - x0) - w + 1.2, Math.abs(z - z0) - d, -y),
    (x, y, z) => Math.max(plane(x, y), -plane(x, y) - 1.7, Math.abs(z - z0) - d - 1, eaves - 1.6 - y),
  ];
}
const arch = (x, z, w, h) => union(box(x, h / 2, z, w, h / 2, 0.5, 0.1), (a, b, c) => Math.max(Math.hypot(a - x, b - h) - w, Math.abs(c - z) - 0.5));
/** A window in its frame. */
const pane = (glow, x, y, z, side) => [m("wood", box(x, y, z, side ? 0.5 : 1.8, 2, side ? 1.8 : 0.5, 0.1)), m(glow, box(side ? x + Math.sign(x) * 0.25 : x, y, side ? z : z + 0.25, side ? 0.5 : 1.15, 1.35, side ? 1.15 : 0.5, 0.05))];
const chimney = (x, z, y, top) => union(box(x, (y + top) / 2, z, 1.2, (top - y) / 2, 1.2, 0.1), box(x, top, z, 1.6, 0.5, 1.6, 0.1));

/** Colours of the four worlds. */
const LOOKS = [
  { wall: "ivory", roof: "coral", stone: "silver", lawn: "moss" }, { wall: "lilac", roof: "violet", stone: "silver", lawn: "pine" },
  { wall: "ivory", roof: "jade", stone: "sand", lawn: "sand" }, { wall: "sand", roof: "blood", stone: "silver", lawn: "snow" },
].map((look) => ({ ...look, wood: "bark" }));

const STAGES = [
  (glow, lit) => {
    const L = Math.hypot(11, 7.6), plane = (x, y) => (Math.abs(x + 2.5) * 11 + (y - 12) * 7.6) / L;
    const flap = (x, y) => (Math.abs(x + 2.5) * 8.4 + (y - 8.6) * 2.9) / Math.hypot(8.4, 2.9);
    return [
      m("roof", (x, y, z) => Math.max(plane(x, y), Math.abs(z) - 6.4, -y)),
      m("ivory", (x, y, z) => Math.max(plane(x, y) - 0.35, -plane(x, y) - 1.6, Math.abs(Math.abs(z) - 5.7) - 0.9, -y)),
      m(glow, (x, y, z) => Math.max(flap(x, y), Math.abs(z - 6.5) - 0.5, 0.6 - y)),
      m("wood", union(stick([-2.5, 11, 6.6], [-4.1, 14.2, 6.8], 0.5), stick([-2.5, 11, 6.6], [-0.9, 14.2, 6.8], 0.5))),
      m("wood", union(stick([6.4, 1.6, 7.4], [11.2, 1.6, 9], 0.9), stick([11, 1.6, 7.2], [6.8, 1.6, 9.4], 0.9))),
      ...(lit ? [m("gold", blend(1, sphere(8.8, 3.6, 8.2, 1.9), stick([8.8, 4, 8.2], [8.4, 7.6, 8.2], 1.3, 0.2))), m("coral", union(stick([7.2, 2.6, 8.6], [6.9, 5.2, 8.6], 0.9, 0.2), stick([10.5, 2.6, 8.4], [10.8, 5.6, 8.4], 0.9, 0.2)))] : []),
    ];
  },
  (glow) => {
    const [walls, top] = house(0, 0, 7, 5.6, 7.6, 14.4);
    return [m("wall", walls), m("roof", top), m("stone", chimney(3.2, -2.4, 9, 15.6)), m("wood", arch(-2.6, 5.8, 1.7, 3.6)), ...pane(glow, 2.6, 4.6, 5.7), ...pane(glow, 5.9, 4.4, 0, true)];
  },
  (glow) => {
    const [walls, top] = house(-1.6, 0, 7.4, 6, 13.2, 20.6), [wing, low] = house(6.4, 1.4, 5, 5.4, 5.6, 11);
    return [
      m("wall", walls), m("roof", top), m("wall", wing), m("roof", low), m("stone", chimney(1.8, -3, 15, 22)),
      m("wood", union(arch(-0.6, 6.1, 1.7, 3.8), box(-1.6, 8, 6, 6.3, 0.45, 0.4, 0.05))),
      ...pane(glow, -4.6, 11.4, 6.1), ...pane(glow, 1.4, 11.4, 6.1), ...pane(glow, -5.2, 4.4, 6.1), ...pane(glow, 6.8, 4.2, 6.9),
      m("gold", (x, y, z) => Math.max(Math.hypot(x + 1.6, y - 16) - 1.2, Math.abs(z - 6.1) - 0.5)),
    ];
  },
  (glow) => {
    const [hall, low] = house(7, 0.6, 4.8, 5, 5.4, 10.8), x0 = -2.2;
    const merlons = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 + 0.3; return box(x0 + Math.cos(a) * 6.1, 19.9, Math.sin(a) * 6.1, 0.8, 1.1, 0.8, 0.1); });
    return [
      m("wall", hall), m("roof", low),
      m("stone", union(lathe([[6.4, 0], [5.6, 2.4], [5, 15]], 0.3, x0, 0), lathe([[5, 15], [6.6, 17.2], [6.6, 18.8]], 0.3, x0, 0), ...merlons)),
      m("roof", lathe([[5.4, 19.4], [3, 23.4], [0.2, 28]], 0.2, x0, 0)), m("gold", union(sphere(x0, 28.4, 0, 0.8), stick([x0, 28, 0], [x0, 32, 0], 0.35), box(x0 + 2.4, 31, 0, 2.2, 1.1, 0.35, 0.05))),
      m("wood", arch(x0, 5.7, 1.7, 3.8)), ...pane(glow, x0 - 1.4, 12.4, 5), ...pane(glow, x0 + 1.7, 8.6, 5.1), ...pane(glow, 7.2, 4, 5.7),
    ];
  },
];
const FIT = 1.42;
/** All of them, one row for each world: every stage with lit and with dark windows. */
export function homes(size) {
  const shapes = STAGES.flatMap((stage) => [true, false].map((lit) => {
    const parts = [...stage(lit ? "gold" : "night", lit), m("lawn", lathe([[12.6, -0.6], [13, 0.2]], 0.5))];
    return draw(parts.map((p) => ({ ...p, shape: (x, y, z) => p.shape(x * FIT, y * FIT - 3, z * FIT) / FIT })), size, { tilt: 16, turn: 0.42, looks: LOOKS });
  }));
  return LOOKS.map((_, world) => shapes.map((s) => s[world]));
}
