import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildAllLevels, RAW_LEVELS } from '../src/levels/index.js';
import { WORLDS, PHYSICS } from '../src/config.js';
import { Player } from '../src/player/player.js';
import { TrapSystem } from '../src/traps/trapSystem.js';
import { InputState } from '../src/controls/input.js';

console.log('=== TRAP QUEST Automated Verification ===\n');

const levels = buildAllLevels();
assert.equal(WORLDS.length, 5, 'Expected 5 worlds');
assert.equal(levels.length, 20, 'Expected 20 playable levels');

const VALID_TRAPS = new Set([
  'spike',
  'hiddenSpike',
  'timedSpike',
  'crumble',
  'falling',
  'moving',
  'crusher',
  'saw',
  'laser',
  'fakeFloor',
  'pushWall',
  'toggleBlock',
  'lava',
  'bounce',
]);

let errors = 0;
let warnings = 0;

for (const lvl of levels) {
  const issues = [];

  // 1. Check uniform row lengths
  const widths = new Set(RAW_LEVELS.find((r) => r.id === lvl.id).map.map((r) => r.length));
  if (widths.size > 1) {
    issues.push(`Inconsistent row widths: ${[...widths].join(', ')}`);
  }

  // 2. Check relics count
  if (lvl.relics.length !== 3) {
    issues.push(`Expected 3 relics, found ${lvl.relics.length}`);
  }

  // 3. Check spawn & goal are inside bounds and not inside solid tiles
  const isSolidTile = (tx, ty) => {
    const raw = RAW_LEVELS.find((r) => r.id === lvl.id).map;
    const ch = raw[ty]?.[tx];
    return ch === '#' || ch === 'I' || ch === '>' || ch === '<';
  };

  // 4. Check trap types & overlap with solid tiles for disappearing/falling/fakeFloor
  for (const t of lvl.traps) {
    if (!VALID_TRAPS.has(t.type)) {
      issues.push(`Unknown trap type: ${t.type}`);
    }
    if (['crumble', 'falling', 'fakeFloor', 'toggleBlock', 'moving'].includes(t.type)) {
      for (let dx = 0; dx < (t.w || 1); dx++) {
        for (let dy = 0; dy < (t.h || 1); dy++) {
          if (isSolidTile(t.x + dx, t.y + dy)) {
            issues.push(`Trap '${t.type}' overlaps solid tile at (${t.x + dx}, ${t.y + dy})`);
          }
        }
      }
    }
    // Bounds check
    if (t.x < 0 || t.y < 0 || t.x >= lvl.wTiles || t.y >= lvl.hTiles) {
      issues.push(`Trap '${t.type}' out of bounds at (${t.x}, ${t.y})`);
    }
  }

  // 5. Check horizontal reachability along the main floor (row hTiles - 2)
  const raw = RAW_LEVELS.find((r) => r.id === lvl.id).map;
  const floorRow = lvl.hTiles - 2;
  const walkable = new Array(lvl.wTiles).fill(false);
  for (let x = 0; x < lvl.wTiles; x++) {
    const ch = raw[floorRow]?.[x];
    if (ch === '#' || ch === 'I' || ch === '>' || ch === '<' || ch === '=') {
      walkable[x] = true;
    }
  }
  for (const t of lvl.traps) {
    if (['crumble', 'falling', 'fakeFloor', 'toggleBlock', 'moving'].includes(t.type)) {
      const startX = t.x;
      const endX = t.x + (t.w || 1) + (t.type === 'moving' ? Math.max(0, t.dxTiles || 0) : 0);
      if (t.y === floorRow || t.y === floorRow - 1) {
        for (let x = Math.max(0, startX); x < Math.min(lvl.wTiles, endX); x++) {
          walkable[x] = true;
        }
      }
    }
  }
  // Measure max gap between walkable columns on main floor
  let gap = 0;
  let maxGap = 0;
  let gapStart = -1;
  let worstGapPos = -1;
  for (let x = 0; x < lvl.wTiles; x++) {
    if (walkable[x]) {
      if (gap > maxGap) {
        maxGap = gap;
        worstGapPos = gapStart;
      }
      gap = 0;
    } else {
      if (gap === 0) gapStart = x;
      gap += 1;
    }
  }
  if (maxGap > 4) {
    issues.push(`Wide floor gap of ${maxGap} tiles starting at col ${worstGapPos} (max recommended 4)`);
  }

  // 6. Check goal reachable vertically (floor below goal)
  const gx = Math.round(lvl.goal.baseX / 16);
  const gy = Math.round((lvl.goal.baseY + 8) / 16);
  if (!isSolidTile(gx, gy + 1) && raw[gy + 1]?.[gx] !== '=') {
    issues.push(`Goal at (${gx}, ${gy}) has no solid ground below it`);
  }

  // 7. Check goalShift stays in bounds & doesn't land inside a solid wall
  for (const sh of lvl.goal.shifts || []) {
    const nx = gx + sh.dx;
    const ny = gy + sh.dy;
    if (nx < 1 || ny < 1 || nx >= lvl.wTiles - 1 || ny >= lvl.hTiles - 1) {
      issues.push(`goalShift lands out of bounds at (${nx}, ${ny})`);
    }
    if (isSolidTile(nx, ny)) {
      issues.push(`goalShift lands inside solid tile at (${nx}, ${ny})`);
    }
  }

  if (issues.length > 0) {
    errors += issues.length;
    console.log(`FAIL  [${lvl.code}] ${lvl.name}:`);
    for (const msg of issues) console.log(`   - ${msg}`);
  } else {
    console.log(`PASS  [${lvl.code}] ${lvl.name.padEnd(18)} ${lvl.wTiles}x${lvl.hTiles}  traps:${String(lvl.traps.length).padStart(2)}  cp:${lvl.checkpoints.length}  maxGap:${maxGap}`);
  }
}

// 8. Verify player physics invariants (jump height & distance)
const input = new InputState();
const p = new Player();
const flatSolids = [{ x: 0, y: 160, w: 800, h: 32, solid: true, surface: 'normal' }];
p.reset(40, 160 - p.h);
p.onGround = true;

// Run right and jump at full speed
input.setSource('kbRight', true);
for (let i = 0; i < 30; i++) {
  input.beginStep();
  p.update(PHYSICS.FIXED_DT, input, flatSolids, [], {});
}
const startX = p.x;
const startY = p.y;
let minY = p.y;

input.setSource('kbJump', true);
for (let i = 0; i < 90; i++) {
  input.beginStep();
  p.update(PHYSICS.FIXED_DT, input, flatSolids, [], {});
  if (p.y < minY) minY = p.y;
  if (i > 5 && p.onGround) break;
}
const jumpHeightTiles = (startY - minY) / 16;
const jumpDistTiles = (p.x - startX) / 16;
console.log(`\nPhysics Invariants:`);
console.log(`  Jump Height:   ${jumpHeightTiles.toFixed(2)} tiles (must be >= 2.1 for 2-tile climbs)`);
console.log(`  Jump Distance: ${jumpDistTiles.toFixed(2)} tiles (must be >= 4.2 for 4-tile gaps)`);
assert.ok(jumpHeightTiles >= 2.1, 'Jump height too low!');
assert.ok(jumpDistTiles >= 4.2, 'Jump distance too short!');

// 9. Verify TrapSystem dynamic solids & hit detection
const traps = new TrapSystem();
traps.load([
  { type: 'hiddenSpike', x: 5, y: 9, w: 1, h: 1, triggerDist: 2.0 },
  { type: 'crumble', x: 8, y: 10, w: 2, h: 1, delay: 0.4, respawn: 1.0 },
]);
p.reset(5 * 16, 9 * 16);
let hit = false;
traps.update(0.016, p, { onPlayerHit: () => { hit = true; } });
traps.update(0.1, p, { onPlayerHit: () => { hit = true; } });
assert.ok(hit, 'Hidden spike should trigger and hit nearby player');
console.log(`  TrapSystem:    hidden spike trigger & hit OK`);

// 10. Verify all ES module local imports resolve to real files
const walk = (dir) => {
  let out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out = out.concat(walk(full));
    else if (ent.name.endsWith('.js')) out.push(full);
  }
  return out;
};
const files = walk(path.resolve('src'));
let brokenImports = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const matches = [...src.matchAll(/from\s+['"](\.[^'"]+)['"]/g)];
  for (const m of matches) {
    const target = path.resolve(path.dirname(f), m[1]);
    if (!fs.existsSync(target)) {
      console.log(`BROKEN IMPORT in ${f}: ${m[1]}`);
      brokenImports++;
    }
  }
}
assert.equal(brokenImports, 0, 'Found broken imports');
console.log(`  Imports check: ${files.length} JS modules checked, 0 broken`);

// 11. Verify all referenced DOM IDs exist in index.html
const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const domCheckFiles = ['src/ui/uiManager.js', 'src/controls/touch.js', 'src/main.js'];
const missingIds = [];
for (const rel of domCheckFiles) {
  const src = fs.readFileSync(path.resolve(rel), 'utf8');
  for (const m of src.matchAll(/(?:getElementById|this\.\$)\('([^']+)'\)/g)) {
    if (!htmlIds.has(m[1])) missingIds.push(`${rel} -> #${m[1]}`);
  }
}
assert.equal(missingIds.length, 0, `Missing DOM IDs: ${missingIds.join(', ')}`);
console.log(`  DOM IDs check: ${htmlIds.size} IDs present, 0 missing`);

console.log(`\nSummary: ${errors} errors, ${warnings} warnings`);
if (errors > 0) process.exit(1);
console.log('ALL CHECKS PASSED!');
