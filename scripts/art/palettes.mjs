// Every colour in the game's art comes from here. Ramps run from dark to light; the seventh tone is the glint.
export const RAMPS = {
  ivory: ["#54304a", "#87525c", "#bd8873", "#dfb98f", "#f5dfb6", "#fff7de", "#ffffff"],
  gold: ["#5a2716", "#8a4418", "#c0711f", "#eaa234", "#ffd25a", "#fff0a8", "#fffbe6"],
  ebony: ["#0d0920", "#1a1439", "#2a2150", "#3d3568", "#575290", "#868bc4", "#c3d0fb"],
  silver: ["#1b1f42", "#343d70", "#5564a0", "#7f94c8", "#aec5e6", "#dcecfb", "#ffffff"],
  sky: ["#14204f", "#1f3c86", "#2f62bd", "#4b8fe6", "#7fbdf8", "#bfe3ff", "#ffffff"],
  coral: ["#5a1433", "#8f2142", "#c93a4e", "#f0605a", "#ff9279", "#ffc7a8", "#ffffff"],
  sand: ["#4a2a3a", "#7b4a48", "#b0755a", "#dba271", "#f4cd98", "#ffecc6", "#ffffff"],
  moss: ["#12343b", "#1d5647", "#33804d", "#5caa54", "#97cf65", "#d6ee95", "#ffffff"],
  jade: ["#0f3a3f", "#176052", "#2a8d66", "#4bbd7c", "#86e29a", "#cdf8c0", "#ffffff"],
  pine: ["#0b2430", "#103d42", "#17594e", "#237a58", "#46a066", "#86c97e", "#e0ffd0"],
  lilac: ["#2c1f5c", "#4a3590", "#7156c4", "#9b83e6", "#c4b2fa", "#e8deff", "#ffffff"],
  violet: ["#24103f", "#43196b", "#6d2b99", "#9a48c4", "#c97ae6", "#eebcfb", "#ffffff"],
  rose: ["#4b1742", "#7e2657", "#b83f6c", "#e5698a", "#ff9fae", "#ffd3d0", "#ffffff"],
  snow: ["#4c5688", "#7885b5", "#a6b4d8", "#cfdaf0", "#eaf2fc", "#ffffff", "#ffffff"],
  blood: ["#2b0a22", "#55102f", "#8c1a38", "#c22a41", "#ea4f51", "#ff8f77", "#ffe0d0"],
  night: ["#070718", "#10122e", "#1b2047", "#2b3466", "#43508c", "#6f80bd", "#b8c8f4"],
  coal: ["#07060f", "#12101f", "#1f1b33", "#322c4d", "#4c456f", "#7770a0", "#c0bbe6"],
  magenta: ["#3a0b3f", "#6a1265", "#a81f8c", "#e04bb0", "#ff86cc", "#ffc8e6", "#ffffff"],
  cyan: ["#0a3350", "#0f5c7e", "#1c92ae", "#43c8d8", "#8cf0ee", "#d2fffa", "#ffffff"],
  bronze: ["#33140c", "#4c2010", "#6e3114", "#8a4418", "#a85a1c", "#c0711f", "#eaa234"],
  sun: ["#c0711f", "#eaa234", "#ffc83f", "#ffdf70", "#fff0a8", "#fffbe6", "#ffffff"],
  bark: ["#1f0f1c", "#34182a", "#4a2a3a", "#623a42", "#7b4a48", "#b0755a", "#dba271"],
  // softer or deeper relatives, for piece sets
  holly: ["#06161d", "#0b2a30", "#11403f", "#1a5a48", "#2f7a55", "#6bb07a", "#d2f7c4"], navy: ["#070d24", "#0f1a3c", "#182a56", "#24407a", "#3b62a8", "#6f9ad8", "#c4dcfb"], mint: ["#2f5548", "#5c8f70", "#8fc49a", "#c0e6bb", "#e2f8d2", "#f6ffe8", "#ffffff"], peach: ["#5e2a2e", "#9a5548", "#d08e6c", "#f2bd94", "#ffdcb8", "#fff0da", "#ffffff"],
  ash: ["#120a10", "#22141c", "#36202a", "#4e303a", "#74484c", "#b07a68", "#ffd0a0"], plum: ["#140822", "#261040", "#3b1a60", "#552884", "#7a44b0", "#b080e0", "#ecd0ff"], blush: ["#5c2a4a", "#9a527a", "#d889a6", "#f8bccb", "#ffdde2", "#fff2f2", "#ffffff"],
  berry: ["#1a0820", "#321038", "#4e1a50", "#702a68", "#a04a8c", "#d888bc", "#ffd8f0"], deep: ["#060a20", "#0c1636", "#142650", "#1e3a70", "#345c9a", "#68a0d0", "#c0ecff"],
  ink: ["#160f2e", "#1d1540", "#261c50", "#2f2460", "#3a2e70", "#473a82", "#5a4c98"],
  glass: ["#5b7fc4", "#86aee6", "#acd0f6", "#cbe6ff", "#e2f4ff", "#f4fcff", "#ffffff"],
};
/** Outlines: warm around light figures, blue-black around dark ones. */
export const INK = { light: "#2b1838", dark: "#0a0720", soft: "#160f2e" };

/** The Home scene at four times of the player's day. */
export const TIMES = {
  dusk: {
    sky: ["#120d33", "#1b1244", "#2a1a59", "#40246f", "#5d3085", "#823f93", "#ab5597", "#d3728f", "#f0988a", "#ffc48f", "#ffe0a3"],
    moon: ["#ffe9c2", "#fff8e2", "#f2cfae", "#dfae9c"], star: ["#8f7fc8", "#d8cdf5", "#ffffff"],
    cloud: ["#5a3483", "#83478f", "#b9648f", "#ee9a8b", "#ffd0a0"],
    far: ["#6b3f8b", "#57337d", "#8c5297", "#c9809c"], near: ["#472a70", "#3a225f", "#5d3780", "#8b5290"],
    tree: [["#3d2664", "#4b2f72", "#5e3b80"], ["#2b1e50", "#36295d", "#463769"], ["#1b173c", "#243049", "#31485a"]],
    water: ["#3a2468", "#7a3f8a", "#d8788f", "#ffd9a0"], ground: ["#120f2a", "#1c1f3a", "#27394a", "#3a5b56", "#6b8a5f", "#b7b26c"],
    stone: ["#2a1f4e", "#43326b", "#6a4c86", "#9a6f9b", "#cf9fae", "#f3cfc0"], roof: ["#3a1546", "#5c1f5c", "#8a2f68", "#bb4a6e", "#e8776f", "#ffb489"], moonAt: [0.77, 0.2, 13],
  },
  night: {
    sky: ["#070920", "#0b0f2e", "#10173f", "#162152", "#1d2e66", "#263f7a", "#31538d", "#40699d", "#5583ab", "#73a0b8", "#98bfc6"],
    moon: ["#e9f3ee", "#ffffff", "#c9dbe0", "#a7bfcf"], star: ["#5f7bb5", "#b7cbec", "#ffffff"],
    cloud: ["#1f3266", "#2d4779", "#42618f", "#6486a8", "#a4c2cc"],
    far: ["#2c4a7f", "#233d70", "#3b5d8f", "#6d93b0"], near: ["#1b2f5e", "#15264f", "#264073", "#43668f"],
    tree: [["#1a2f58", "#213b66", "#2c4b74"], ["#101f40", "#16294d", "#1f385b"], ["#0a1229", "#0f2036", "#173546"]],
    water: ["#14264f", "#2d4f82", "#86aebf", "#eef8ee"], ground: ["#080c1e", "#0e172c", "#142a3a", "#1f4448", "#38695a", "#6f9b78"],
    stone: ["#111b3f", "#1d2c5a", "#334a7c", "#54719c", "#86a5bb", "#c2d9d8"], roof: ["#1a1140", "#2d1b5c", "#46307d", "#66509b", "#9180b8", "#c4b8d8"], moonAt: [0.77, 0.2, 13],
  },
  day: {
    sky: ["#2f63c9", "#3b76d6", "#4a8ae0", "#5c9de8", "#72b0ee", "#8bc2f2", "#a5d2f5", "#bfe0f6", "#d6ebf5", "#eaf3ef", "#fbf6df"],
    moon: ["#fff3b0", "#fffbe0", "#ffe588", "#ffd45e"], star: null,
    cloud: ["#9cbfe8", "#bcd6f0", "#dcebf7", "#f7fbfd", "#ffffff"],
    far: ["#7d9fd6", "#6a8cc6", "#9db9e3", "#e4eef8"], near: ["#5b86b5", "#4a73a2", "#7ba4c5", "#b7d3dd"],
    tree: [["#4f8f8a", "#61a390", "#7dba98"], ["#2f7268", "#3f8a70", "#5fa878"], ["#1d5350", "#2b6e58", "#4a9462"]],
    water: ["#3f86c8", "#7fb8e6", "#cfeaf6", "#ffffff"], ground: ["#1c4a3c", "#2a6a48", "#3f8a50", "#63ad58", "#95cb66", "#cfe37e"],
    stone: ["#4d5a8c", "#6c7bab", "#93a2c8", "#b9c5de", "#dbe3ee", "#fbf8ee"], roof: ["#7a2a4e", "#a63a55", "#cf5058", "#ea7460", "#f79c74", "#ffc79a"], moonAt: [0.2, 0.16, 11],
  },
  dawn: {
    sky: ["#3b4a9a", "#4c5cab", "#6470ba", "#8286c6", "#a29ccd", "#c1b0d0", "#dcc3cf", "#f0d3c8", "#fbe0bd", "#ffeab4", "#fff4c0"],
    moon: ["#ffe9a0", "#fff8d8", "#ffd87a", "#ffc266"], star: null,
    cloud: ["#8a86c2", "#b3a0cb", "#dcbccb", "#f9d8c4", "#fff2cf"],
    far: ["#8b86c4", "#7874b6", "#a99fd0", "#f0d0cd"], near: ["#6667a5", "#565793", "#8380b8", "#c3a9c6"],
    tree: [["#5a6a9c", "#6b7da5", "#8696b0"], ["#3a5582", "#4a6b8c", "#658a97"], ["#24405f", "#33596b", "#50807a"]],
    water: ["#6470b4", "#a59ccc", "#f2cfc6", "#fff6d0"], ground: ["#1f3450", "#2c4c5c", "#41706a", "#669671", "#9cba78", "#dfdb92"],
    stone: ["#4a4683", "#6a62a0", "#9284b8", "#bda5c8", "#e2c5cd", "#fdeac8"], roof: ["#5c2a6c", "#81397c", "#ab4f85", "#d26d8a", "#ee958e", "#ffc3a0"], moonAt: [0.22, 0.42, 12],
  },
};
