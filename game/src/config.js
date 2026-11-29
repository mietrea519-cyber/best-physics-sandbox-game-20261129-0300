// Gravity Atelier — shared constants, palettes, materials, tools, missions.
export const WORLD_W = 1280;
export const WORLD_H = 720;
export const FLOOR_Y = 640;
export const GAP_LEFT = 560;
export const GAP_RIGHT = 730;
export const MAX_BODIES = 220;
export const GRAVITY_BASE = 980;
export const STEP = 1 / 120;

export const PALETTE = {
  skyTop: '#bfe3f2', skyMid: '#e8f3ee', skyBot: '#f6ead2',
  bench: '#b98a56', benchDark: '#9c6f3e', benchEdge: '#7d5730',
  pegboard: '#e9dcc3', pegDot: '#cbb98f',
  grid: 'rgba(90,70,40,0.08)',
  panel: '#fff8ec', panelEdge: '#d9c49a',
  ink: '#3a2c1c', inkSoft: '#6b5638',
  accent: '#c96f2e', accent2: '#2e7d6b', gold: '#e8a91c',
};

export const MATERIALS = {
  wood:   { label: 'Wood',   density: 0.9, friction: 0.55, bounce: 0.25, fill: '#c99a5b', edge: '#8a6132', grain: '#a87c3f' },
  metal:  { label: 'Metal',  density: 2.6, friction: 0.35, bounce: 0.15, fill: '#9aa7b4', edge: '#5d6b7a', grain: '#7c8b9c' },
  rubber: { label: 'Rubber', density: 1.1, friction: 0.85, bounce: 0.82, fill: '#d95f4b', edge: '#9c3524', grain: '#b84a38' },
  stone:  { label: 'Stone',  density: 3.4, friction: 0.7,  bounce: 0.02, fill: '#8d8578', edge: '#5c554b', grain: '#6f675c' },
  ice:    { label: 'Ice',    density: 0.8, friction: 0.04, bounce: 0.35, fill: '#bfe8f2', edge: '#6fa8bd', grain: '#8fc9dd' },
};

export const TOOLS = [
  { id: 'grab',   label: 'Grab',   icon: '✋', hint: 'Drag & fling bodies' },
  { id: 'ball',   label: 'Ball',   icon: '●', hint: 'Click to drop a ball' },
  { id: 'box',    label: 'Box',    icon: '▣', hint: 'Click to drop a box' },
  { id: 'plank',  label: 'Plank',  icon: '▬', hint: 'Long thin beam' },
  { id: 'wheel',  label: 'Wheel',  icon: '◉', hint: 'Rolls freely' },
  { id: 'ramp',   label: 'Ramp',   icon: '◢', hint: 'Sloped wedge' },
  { id: 'spring', label: 'Spring', icon: '〰', hint: 'Bouncy launcher' },
  { id: 'rope',   label: 'Rope',   icon: '➰', hint: 'Joint tool: rope' },
  { id: 'pin',    label: 'Pin',    icon: '📌', hint: 'Anchor a body' },
  { id: 'bomb',   label: 'Bomb',   icon: '💣', hint: 'Click to explode' },
  { id: 'sand',   label: 'Sand',   icon: '∴', hint: 'Pour sand grains' },
  { id: 'well',   label: 'Well',   icon: '🌀', hint: 'Gravity well' },
  { id: 'joint',  label: 'Weld',   icon: '🔩', hint: 'Click two bodies to weld' },
  { id: 'eraser', label: 'Erase',  icon: '⌫', hint: 'Click a body to delete' },
];

export const MISSIONS = [
  { id: 'bridge',  n: 1, title: 'Span the Chasm',  goal: 'Bridge the gap so a ball rolls to the far side.', par: 4,  limit: 90 },
  { id: 'topple',  n: 2, title: 'Topple the Tower', goal: 'Knock the tower down with at most 3 balls.', par: 3,  limit: 60 },
  { id: 'basket',  n: 3, title: 'Into the Basket', goal: 'Launch a ball into the basket with ramp + spring.', par: 5, limit: 90 },
  { id: 'vehicle', n: 4, title: 'Reach the Flag',  goal: 'Build a wheeled vehicle that reaches the flag.', par: 6, limit: 120 },
  { id: 'chain',   n: 5, title: 'Chain Reaction',  goal: 'One click sets off a chain that topples 4 dominoes.', par: 8, limit: 90 },
];

export const PRESETS = [
  { id: 'tower', label: 'Tower' },
  { id: 'dominoes', label: 'Dominoes' },
  { id: 'pyramid', label: 'Pyramid' },
  { id: 'pendulum', label: 'Pendulum' },
  { id: 'ramp-run', label: 'Ramp Run' },
];
