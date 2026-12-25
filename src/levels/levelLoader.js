export function parseLevel(def) {
  const rows = def.map;
  const hTiles = rows.length;
  const wTiles = Math.max(...rows.map((r) => r.length));
  const solids = [];
  const oneWays = [];
  const tiles = [];
  const traps = [];
  const checkpoints = [];
  const relics = [];
  let spawn = { x: 2, y: hTiles - 3 };
  let goal = { x: wTiles - 3, y: hTiles - 3 };

  for (let y = 0; y < hTiles; y++) {
    const row = rows[y];
    for (let x = 0; x < wTiles; x++) {
      const ch = row[x] || '.';
      if (ch === '#') {
        const above = y > 0 ? (rows[y - 1][x] || '.') : '.';
        const isTop = above !== '#' && above !== 'I';
        const tile = { x: x * 16, y: y * 16, w: 16, h: 16, solid: true, surface: 'normal', kind: isTop ? 'top' : 'fill' };
        solids.push(tile);
        tiles.push(tile);
      } else if (ch === 'I') {
        const tile = { x: x * 16, y: y * 16, w: 16, h: 16, solid: true, surface: 'ice', kind: 'ice' };
        solids.push(tile);
        tiles.push(tile);
      } else if (ch === '=') {
        const tile = { x: x * 16, y: y * 16, w: 16, h: 6, solid: true, surface: 'normal', kind: 'oneway' };
        oneWays.push(tile);
        tiles.push(tile);
      } else if (ch === '>') {
        const tile = { x: x * 16, y: y * 16, w: 16, h: 16, solid: true, surface: 'conveyor_r', kind: 'conveyor_r' };
        solids.push(tile);
        tiles.push(tile);
      } else if (ch === '<') {
        const tile = { x: x * 16, y: y * 16, w: 16, h: 16, solid: true, surface: 'conveyor_l', kind: 'conveyor_l' };
        solids.push(tile);
        tiles.push(tile);
      } else if (ch === '^') {
        traps.push({ type: 'spike', x, y, w: 1, h: 1, dir: 'up' });
      } else if (ch === 'v') {
        traps.push({ type: 'spike', x, y, w: 1, h: 1, dir: 'down' });
      } else if (ch === 'L') {
        traps.push({ type: 'lava', x, y, w: 1, h: 1 });
      } else if (ch === 'B') {
        traps.push({ type: 'bounce', x, y, w: 1, h: 1 });
      } else if (ch === 'S') {
        spawn = { x, y };
      } else if (ch === 'G') {
        goal = { x, y };
      } else if (ch === 'C') {
        checkpoints.push({ x: x * 16, y: y * 16 - 8, active: false });
      } else if (ch === '*') {
        relics.push({ x: x * 16 + 8, y: y * 16 + 8, collected: false, index: relics.length });
      }
    }
  }

  // Merge extra explicit trap definitions
  if (Array.isArray(def.traps)) {
    for (const t of def.traps) {
      traps.push({ ...t });
    }
  }

  // Goal portal with optional sneaky troll shift!
  const goalObj = {
    x: goal.x * 16,
    y: goal.y * 16 - 8,
    baseX: goal.x * 16,
    baseY: goal.y * 16 - 8,
    w: 16,
    h: 24,
    shifts: def.goalShift ? [...def.goalShift] : [],
    shiftIndex: 0,
    sneakTriggered: false,
  };

  return {
    id: def.id,
    worldId: def.worldId,
    code: def.code,
    name: def.name,
    hint: def.hint || '',
    wTiles,
    hTiles,
    worldW: wTiles * 16,
    worldH: hTiles * 16,
    solids,
    oneWays,
    tiles,
    traps,
    checkpoints,
    relics: relics.slice(0, 3),
    spawn: { x: spawn.x * 16 + 3, y: spawn.y * 16 + 2 },
    goal: goalObj,
    fakeGoals: (def.fakeGoals || []).map((fg) => ({
      x: fg.x * 16,
      y: fg.y * 16 - 8,
      w: 16,
      h: 24,
      triggered: false,
    })),
    signs: (def.signs || []).map((s) => ({ x: s.x * 16, y: s.y * 16, text: s.text })),
  };
}
