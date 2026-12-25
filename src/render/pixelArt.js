import { WORLDS } from '../config.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function drawGrid(ctx, rows, palette, ox = 0, oy = 0, px = 1) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x * px, oy + y * px, px, px);
    }
  }
}

const HERO_PALETTE = {
  o: '#070a14', // crisp dark outline
  h: '#1f6a3c', // hood deep shade
  H: '#3ca358', // hood mid
  g: '#8dff57', // glowing lime hood/scarf
  G: '#dcffad', // bright lime rim highlight
  t: '#163c44', // tunic shadow
  T: '#2b7b7d', // tunic main
  u: '#48b3ab', // tunic light
  s: '#ffe8cc', // warm face skin
  p: '#f0b893', // skin cheek shadow
  e: '#080c18', // eye dark
  w: '#ffffff', // eye sparkle shine
  b: '#ffd447', // bright gold lantern/buckle
  B: '#fff3a8', // gold shine
  k: '#362119', // boot dark
  c: '#754b37', // boot light
  r: '#ff4f6d', // panic/red X
};

// High-clarity 16x16 grid rendered crisply onto 32x32 canvases (2px crisp micro-blocks + sub-pixel eyes/shine!)
const HERO_FRAMES = {
  idle0: [
    '.....oooooo.....',
    '....oGGgggBbo...',
    '...ogGHhhhhGgo..',
    '...oHhhhhhhhho..',
    '...oossesesso...',
    '...oopssssspo...',
    '..ogGGssssGGgo..',
    '.oGg.oTuuTTTo...',
    '.oo..oTuBbTTo...',
    '.....oTTuuTTo...',
    '.....ottTTtto...',
    '.....oTT..TTo...',
    '.....oko..oko...',
    '.....oco..oco...',
    '.....ooo..ooo...',
    '................',
  ],
  idle1: [
    '................',
    '.....oooooo.....',
    '....oGGgggBbo...',
    '...ogGHhhhhGgo..',
    '...oHhhhhhhhho..',
    '...oossesesso...',
    '...oopssssspo...',
    '..ogGGssssGGgo..',
    '.oGg.oTuuTTTo...',
    '.oo..oTuBbTTo...',
    '.....oTTuuTTo...',
    '.....ottTTtto...',
    '.....oTT..TTo...',
    '.....oko..oko...',
    '.....oco..oco...',
    '.....ooo..ooo...',
  ],
  idleBlink: [
    '.....oooooo.....',
    '....oGGgggBbo...',
    '...ogGHhhhhGgo..',
    '...oHhhhhhhhho..',
    '...oosooooso....',
    '...oopssssspo...',
    '..ogGGssssGGgo..',
    '.oGg.oTuuTTTo...',
    '.oo..oTuBbTTo...',
    '.....oTTuuTTo...',
    '.....ottTTtto...',
    '.....oTT..TTo...',
    '.....oko..oko...',
    '.....oco..oco...',
    '.....ooo..ooo...',
    '................',
  ],
  run0: [
    '.....oooooo.....',
    '....oGGgggBbo...',
    '...ogGHhhhhGgo..',
    '...oHhhhhhhhho..',
    '...oossesesso...',
    '...oopssssspo...',
    '.ogGGGssssGGgo..',
    'oGgg.oTuuTTTo...',
    'ooo..oTuBbTTo...',
    '.....oTTuuTTo...',
    '....ottTTtttto..',
    '...oTT....oTT...',
    '..oko......oko..',
    '..ooo......ooo..',
    '................',
    '................',
  ],
  run1: [
    '................',
    '.....oooooo.....',
    '....oGGgggBbo...',
    '...ogGHhhhhGgo..',
    '...oHhhhhhhhho..',
    '...oossesesso...',
    '..ogGGssssGGgo..',
    'oGgg.oTuuTTTo...',
    '.oo..oTuBbTTo...',
    '.....oTTuuTTo...',
    '.....ottTTtto...',
    '.....oTT.TTo....',
    '....oko...oko...',
    '....ooo...ooo...',
    '................',
    '................',
  ],
  run2: [
    '.....oooooo.....',
    '....oGGgggBbo...',
    '...ogGHhhhhGgo..',
    '...oHhhhhhhhho..',
    '...oossesesso...',
    '...oopssssspo...',
    '..ogGGssssGGgo..',
    'oGg..oTuuTTTo...',
    'ooo..oTuBbTTo...',
    '.....oTTuuTTo...',
    '.....ottTTtto...',
    '....oTT..TTo....',
    '...oko...oko....',
    '...ooo...ooo....',
    '................',
    '................',
  ],
  run3: [
    '................',
    '.....oooooo.....',
    '....oGGgggBbo...',
    '...ogGHhhhhGgo..',
    '...oHhhhhhhhho..',
    '...oossesesso...',
    '.ogGGGssssGGgo..',
    'oGg..oTuuTTTo...',
    'ooo..oTuBbTTo...',
    '.....oTTuuTTo...',
    '.....ottTTtto...',
    '......oTTTTTo...',
    '......okoko.....',
    '......ooooo.....',
    '................',
    '................',
  ],
  jump: [
    '.....oooooo.....',
    '....oGGgggBbo...',
    '...ogGHhhhhGgo..',
    '...oHhhhhhhhho..',
    '...oossesesso...',
    '...oopssssspo...',
    '..ogGGssssGGgo..',
    '.oG..oTuuTTTo...',
    '.oo..oTuBbTTo...',
    '.oo..oTTuuTTo...',
    '....ottTTtttto..',
    '...oTT...oTTo...',
    '...oko....ooo...',
    '...ooo..........',
    '................',
    '................',
  ],
  fall: [
    '..oo.oooooo.oo..',
    '.oGgGGgggBboGo..',
    '..ogGHhhhhGgo...',
    '...oHhhhhhhhho..',
    '...oossesesso...',
    '...oopssssspo...',
    '...oggssssggo...',
    '.....oTuuTTTo...',
    '.....oTuBbTTo...',
    '.....oTTuuTTo...',
    '....ottT.ttto...',
    '...oTT...oTT....',
    '...oko....oko...',
    '...ooo....ooo...',
    '................',
    '................',
  ],
  dead: [
    '.....oooooo.....',
    '....oGGgggBbo...',
    '...ogGHhhhhGgo..',
    '...oHhhhhhhhho..',
    '...ooreoseroo...',
    '...oossoossro...',
    '..ogGGssssGGgo..',
    '.oGg.oTuuTTTo...',
    '.oo..oTuBbTTo...',
    '.....oTTuuTTo...',
    '.....ottTTtto...',
    '.....oTT..TTo...',
    '.....oko..oko...',
    '.....oco..oco...',
    '.....ooo..ooo...',
    '................',
  ],
};

function makeSolidTile(world, variant = 'top') {
  // 32x32 HD pixel-art tile (represents 16x16 logical world units -> 2x crisper bevels & details!)
  const { c, ctx } = makeCanvas(32, 32);

  // Outer deep stone rim
  ctx.fillStyle = world.tileEdge;
  ctx.fillRect(0, 0, 32, 32);

  // Main rich interior fill with subtle vertical shading
  const g = ctx.createLinearGradient(0, 0, 0, 32);
  g.addColorStop(0, world.tileBrick);
  g.addColorStop(1, world.tileMain);
  ctx.fillStyle = g;
  ctx.fillRect(2, 2, 28, 28);

  // Carved brick blocks with bevel highlights
  const drawBrick = (x, y, w, h) => {
    ctx.fillStyle = world.tileEdge;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = world.tileBrick;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    // Top subtle light catch
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(x + 1, y + 1, w - 2, 2);
    // Bottom subtle shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 1, y + h - 3, w - 2, 2);
  };

  drawBrick(2, 10, 13, 10);
  drawBrick(17, 10, 13, 10);
  drawBrick(2, 21, 7, 9);
  drawBrick(10, 21, 13, 9);
  drawBrick(24, 21, 6, 9);

  // Tiny accent details per world
  if (world.key === 'lava') {
    // Glowing magma fissure veins
    ctx.fillStyle = '#ff6f3d';
    ctx.fillRect(15, 14, 2, 6);
    ctx.fillRect(14, 17, 4, 1);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(15, 16, 2, 2);
  } else if (world.key === 'cyber') {
    // Glowing circuit trace lines
    ctx.fillStyle = 'rgba(0, 245, 212, 0.35)';
    ctx.fillRect(6, 15, 8, 1);
    ctx.fillRect(14, 15, 1, 5);
    ctx.fillStyle = '#ff4ecd';
    ctx.fillRect(13, 19, 3, 2);
  } else if (world.key === 'frozen') {
    // Crystalline frost glint
    ctx.fillStyle = 'rgba(200, 248, 255, 0.28)';
    ctx.fillRect(5, 13, 4, 2);
    ctx.fillRect(20, 23, 5, 2);
  } else if (world.key === 'haunted') {
    // Subtle rune crack
    ctx.fillStyle = 'rgba(192, 132, 252, 0.25)';
    ctx.fillRect(15, 12, 2, 12);
    ctx.fillRect(11, 17, 10, 2);
  } else {
    // Subtle moss flecks
    ctx.fillStyle = 'rgba(141, 255, 87, 0.16)';
    ctx.fillRect(4, 13, 4, 2);
    ctx.fillRect(22, 12, 3, 2);
  }

  if (variant === 'top') {
    // Rich shadowed grass/snow/neon crust ledge
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(0, 8, 32, 4);

    ctx.fillStyle = world.tileEdge;
    ctx.fillRect(0, 0, 32, 9);

    const topGrad = ctx.createLinearGradient(0, 0, 0, 8);
    topGrad.addColorStop(0, world.tileHighlight);
    topGrad.addColorStop(0.45, world.tileTop);
    topGrad.addColorStop(1, world.tileBrick);
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 1, 32, 7);

    // Bright specular crisp line across top edge
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(1, 1, 12, 2);
    ctx.fillRect(16, 1, 10, 2);
    ctx.fillRect(28, 1, 3, 2);

    // Lush overhanging drapes / tufts
    ctx.fillStyle = world.tileTop;
    ctx.fillRect(3, 8, 4, 4);
    ctx.fillRect(4, 12, 2, 2);
    ctx.fillRect(13, 8, 6, 3);
    ctx.fillRect(24, 8, 4, 5);
    ctx.fillRect(25, 13, 2, 2);

    // Rounded top micro corners
    ctx.clearRect(0, 0, 1, 1);
    ctx.clearRect(31, 0, 1, 1);
  } else {
    // Deep subsurface tile gets slightly darker so top walkable edge pops!
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 0, 32, 32);
    drawBrick(2, 1, 12, 8);
    drawBrick(16, 1, 14, 8);
  }

  return c;
}

function makeIceTile() {
  const { c, ctx } = makeCanvas(32, 32);
  ctx.fillStyle = '#0e2d4f';
  ctx.fillRect(0, 0, 32, 32);

  const g = ctx.createLinearGradient(0, 0, 0, 32);
  g.addColorStop(0, '#9bf5ff');
  g.addColorStop(0.24, '#47d7f7');
  g.addColorStop(0.55, '#2579b8');
  g.addColorStop(1, '#164b7d');
  ctx.fillStyle = g;
  ctx.fillRect(1, 1, 30, 30);

  // Diagonal glossy specular streaks
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.moveTo(4, 2);
  ctx.lineTo(12, 2);
  ctx.lineTo(4, 18);
  ctx.lineTo(2, 18);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(16, 2);
  ctx.lineTo(21, 2);
  ctx.lineTo(9, 26);
  ctx.lineTo(5, 26);
  ctx.fill();

  // Bright icy rim
  ctx.fillStyle = '#e8fcff';
  ctx.fillRect(1, 1, 30, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 29, 32, 3);
  return c;
}

function makeOneWayTile(world) {
  const { c, ctx } = makeCanvas(32, 14);
  ctx.fillStyle = '#080c17';
  ctx.fillRect(0, 0, 32, 12);

  // Plank body
  ctx.fillStyle = world.tileBrick;
  ctx.fillRect(1, 3, 30, 7);

  // Bright top walkable surface
  ctx.fillStyle = world.tileTop;
  ctx.fillRect(0, 1, 32, 4);
  ctx.fillStyle = world.tileHighlight;
  ctx.fillRect(2, 1, 11, 2);
  ctx.fillRect(17, 1, 10, 2);

  // Vertical plank joints & bolts
  ctx.fillStyle = world.tileEdge;
  ctx.fillRect(10, 2, 2, 8);
  ctx.fillRect(22, 2, 2, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(4, 6, 2, 2);
  ctx.fillRect(16, 6, 2, 2);
  ctx.fillRect(26, 6, 2, 2);

  // Subtle downward shadow teeth
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(2, 12, 28, 2);
  return c;
}

function makeSpikeSprite(color, dir = 'up') {
  const { c, ctx } = makeCanvas(32, 32);
  ctx.save();
  if (dir === 'down') {
    ctx.translate(0, 32);
    ctx.scale(1, -1);
  }
  const drawSpike = (ox) => {
    // Dark outline
    ctx.fillStyle = '#070a14';
    ctx.beginPath();
    ctx.moveTo(ox, 32);
    ctx.lineTo(ox + 8, 4);
    ctx.lineTo(ox + 16, 32);
    ctx.fill();

    // Left lit blade face
    ctx.fillStyle = '#e6eef8';
    ctx.beginPath();
    ctx.moveTo(ox + 2, 31);
    ctx.lineTo(ox + 8, 7);
    ctx.lineTo(ox + 8, 31);
    ctx.fill();

    // Right shaded blade face
    ctx.fillStyle = '#8fa3bd';
    ctx.beginPath();
    ctx.moveTo(ox + 8, 7);
    ctx.lineTo(ox + 14, 31);
    ctx.lineTo(ox + 8, 31);
    ctx.fill();

    // Glowing hazard tip
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ox + 5, 17);
    ctx.lineTo(ox + 8, 7);
    ctx.lineTo(ox + 11, 17);
    ctx.fill();

    // Specular glint
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + 7, 9, 2, 5);
  };
  drawSpike(0);
  drawSpike(16);

  // Solid metal base plate
  ctx.fillStyle = '#070a14';
  ctx.fillRect(0, 28, 32, 4);
  ctx.fillStyle = '#5c708f';
  ctx.fillRect(1, 29, 30, 2);
  ctx.restore();
  return c;
}

function makeRelicSprite() {
  const { c, ctx } = makeCanvas(24, 24);
  // Crisp faceted emerald diamond gem
  ctx.fillStyle = '#061a12';
  ctx.beginPath();
  ctx.moveTo(12, 1);
  ctx.lineTo(22, 12);
  ctx.lineTo(12, 23);
  ctx.lineTo(2, 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#25c967';
  ctx.beginPath();
  ctx.moveTo(12, 3);
  ctx.lineTo(20, 12);
  ctx.lineTo(12, 21);
  ctx.lineTo(4, 12);
  ctx.closePath();
  ctx.fill();

  // Upper bright facet
  ctx.fillStyle = '#a8ff78';
  ctx.beginPath();
  ctx.moveTo(12, 3);
  ctx.lineTo(17, 10);
  ctx.lineTo(12, 12);
  ctx.lineTo(7, 10);
  ctx.closePath();
  ctx.fill();

  // Deep bottom-right facet
  ctx.fillStyle = '#0e7843';
  ctx.beginPath();
  ctx.moveTo(12, 12);
  ctx.lineTo(20, 12);
  ctx.lineTo(12, 21);
  ctx.closePath();
  ctx.fill();

  // Pure white sparkle glint
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, 6, 3, 3);
  ctx.fillRect(9, 7, 5, 1);
  return c;
}

function makeBounceSprite() {
  const { c, ctx } = makeCanvas(32, 32);
  // Metal anchor base
  ctx.fillStyle = '#080c17';
  ctx.fillRect(3, 23, 26, 9);
  ctx.fillStyle = '#475569';
  ctx.fillRect(5, 25, 22, 5);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(5, 25, 22, 2);

  // Coiled brass spring
  ctx.fillStyle = '#b45309';
  ctx.fillRect(9, 17, 14, 7);
  ctx.fillStyle = '#ffd447';
  ctx.fillRect(8, 16, 16, 3);
  ctx.fillRect(10, 21, 12, 2);

  // Plush glowing lime bounce pad cap
  ctx.fillStyle = '#081c11';
  ctx.fillRect(0, 7, 32, 11);
  const g = ctx.createLinearGradient(0, 8, 0, 17);
  g.addColorStop(0, '#d8ff9e');
  g.addColorStop(0.5, '#72ff45');
  g.addColorStop(1, '#26a83c');
  ctx.fillStyle = g;
  ctx.fillRect(2, 9, 28, 7);

  // Bright upward chevron icon
  ctx.fillStyle = '#0d3b18';
  ctx.fillRect(14, 10, 4, 2);
  ctx.fillRect(11, 12, 10, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4, 9, 7, 2);
  ctx.fillRect(22, 9, 5, 2);
  return c;
}

function makeCheckpointSprite(active) {
  const { c, ctx } = makeCanvas(32, 48);
  // Iron base pedestal
  ctx.fillStyle = '#070b17';
  ctx.fillRect(7, 41, 18, 7);
  ctx.fillStyle = '#475569';
  ctx.fillRect(9, 43, 14, 3);

  // Post
  ctx.fillStyle = '#070b17';
  ctx.fillRect(13, 10, 6, 33);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(15, 12, 2, 30);

  // Hanging lantern bracket
  ctx.fillStyle = '#334155';
  ctx.fillRect(10, 4, 12, 4);
  ctx.fillRect(13, 0, 6, 4);

  // Lantern glass body
  ctx.fillStyle = '#070b17';
  ctx.fillRect(8, 7, 16, 17);
  if (active) {
    const g = ctx.createRadialGradient(16, 15, 1, 16, 15, 8);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#b8ff7a');
    g.addColorStop(1, '#32d96c');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = '#2d3f59';
  }
  ctx.fillRect(10, 9, 12, 13);

  // Lantern window bars
  ctx.fillStyle = active ? '#ffd447' : '#64748b';
  ctx.fillRect(8, 7, 16, 3);
  ctx.fillRect(8, 21, 16, 3);
  ctx.fillRect(15, 9, 2, 13);

  if (active) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(12, 11, 3, 4);
  }
  return c;
}

function makePropSprites(world) {
  const props = [];
  if (world.key === 'forest') {
    // Glowing mushroom cluster
    const m = makeCanvas(24, 18);
    m.ctx.fillStyle = '#d9c4a3';
    m.ctx.fillRect(6, 10, 4, 8);
    m.ctx.fillRect(15, 12, 3, 6);
    m.ctx.fillStyle = '#39e86c';
    m.ctx.fillRect(2, 6, 12, 5);
    m.ctx.fillRect(4, 4, 8, 2);
    m.ctx.fillStyle = '#8dff57';
    m.ctx.fillRect(5, 5, 3, 2);
    m.ctx.fillStyle = '#ff6b8b';
    m.ctx.fillRect(12, 9, 9, 4);
    m.ctx.fillStyle = '#fff3f6';
    m.ctx.fillRect(14, 10, 2, 2);
    props.push(m.c);

    // Lush fern tuft
    const f = makeCanvas(24, 14);
    f.ctx.fillStyle = '#248f48';
    f.ctx.fillRect(4, 8, 4, 6);
    f.ctx.fillRect(10, 4, 4, 10);
    f.ctx.fillRect(16, 7, 4, 7);
    f.ctx.fillStyle = '#8dff57';
    f.ctx.fillRect(11, 3, 2, 4);
    f.ctx.fillRect(5, 7, 2, 3);
    f.ctx.fillRect(17, 6, 2, 3);
    props.push(f.c);
  } else if (world.key === 'lava') {
    const cr = makeCanvas(22, 18);
    cr.ctx.fillStyle = '#ff6f3d';
    cr.ctx.fillRect(6, 6, 5, 12);
    cr.ctx.fillRect(12, 9, 5, 9);
    cr.ctx.fillStyle = '#ffd166';
    cr.ctx.fillRect(7, 4, 3, 6);
    cr.ctx.fillRect(13, 8, 2, 4);
    props.push(cr.c);
  } else if (world.key === 'frozen') {
    const cr = makeCanvas(22, 18);
    cr.ctx.fillStyle = '#4ad7f7';
    cr.ctx.fillRect(5, 6, 5, 12);
    cr.ctx.fillRect(12, 8, 5, 10);
    cr.ctx.fillStyle = '#e8fcff';
    cr.ctx.fillRect(6, 4, 3, 7);
    cr.ctx.fillRect(13, 7, 2, 5);
    props.push(cr.c);
  } else if (world.key === 'haunted') {
    const cd = makeCanvas(20, 18);
    cd.ctx.fillStyle = '#5c4d7d';
    cd.ctx.fillRect(5, 12, 10, 6);
    cd.ctx.fillStyle = '#e8d8ff';
    cd.ctx.fillRect(8, 6, 4, 7);
    cd.ctx.fillStyle = '#ffd447';
    cd.ctx.fillRect(9, 2, 2, 4);
    cd.ctx.fillStyle = '#ff9d3b';
    cd.ctx.fillRect(8, 3, 4, 2);
    props.push(cd.c);
  } else if (world.key === 'cyber') {
    const ant = makeCanvas(22, 20);
    ant.ctx.fillStyle = '#334155';
    ant.ctx.fillRect(9, 4, 4, 16);
    ant.ctx.fillStyle = '#00f5d4';
    ant.ctx.fillRect(6, 12, 10, 2);
    ant.ctx.fillStyle = '#ff4ecd';
    ant.ctx.fillRect(9, 1, 4, 4);
    props.push(ant.c);
  }
  return props;
}

export class PixelAtlas {
  constructor() {
    this.hero = {};
    this.tiles = {};
    this.spikes = {};
    this.props = {};
    this.ice = makeIceTile();
    this.relic = makeRelicSprite();
    this.bounce = makeBounceSprite();
    this.checkpointOff = makeCheckpointSprite(false);
    this.checkpointOn = makeCheckpointSprite(true);

    for (const [name, grid] of Object.entries(HERO_FRAMES)) {
      const { c, ctx } = makeCanvas(32, 32);
      drawGrid(ctx, grid, HERO_PALETTE, 0, 0, 2);
      // Add crisp white eye glints on living frames for instant life & charm!
      if (name !== 'dead' && name !== 'idleBlink') {
        const yOff = name === 'idle1' || name === 'run1' || name === 'run3' ? 2 : 0;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(14, 8 + yOff, 1, 1);
        ctx.fillRect(20, 8 + yOff, 1, 1);
      }
      this.hero[name] = c;
    }

    for (const world of WORLDS) {
      this.tiles[world.key] = {
        top: makeSolidTile(world, 'top'),
        fill: makeSolidTile(world, 'fill'),
        oneway: makeOneWayTile(world),
      };
      this.spikes[world.key] = {
        up: makeSpikeSprite(world.hazard, 'up'),
        down: makeSpikeSprite(world.hazard, 'down'),
      };
      this.props[world.key] = makePropSprites(world);
    }
  }
}
