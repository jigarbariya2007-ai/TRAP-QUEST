import { getWorldById } from '../config.js';
import { renderPortal } from '../traps/worldProps.js';

/**
 * Renders a crisp, lively animated diorama behind the Main Menu.
 */
export class MenuDiorama {
  constructor(atlas, backgrounds) {
    this.atlas = atlas;
    this.backgrounds = backgrounds;
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
  }

  render(ctx, viewW, viewH, reducedMotion = false) {
    const world = getWorldById(1);
    const scroll = reducedMotion ? 0 : this.time * 16;
    this.backgrounds.render(ctx, viewW, viewH, scroll, world, reducedMotion);

    const floorY = viewH - 32;
    const wt = this.atlas.tiles.forest;
    for (let x = -16; x < viewW + 16; x += 16) {
      ctx.drawImage(wt.top, x, floorY, 16, 16);
      ctx.drawImage(wt.fill, x, floorY + 16, 16, 16);
    }

    // Little decorative mushrooms/ferns on the ground
    const props = this.atlas.props.forest || [];
    if (props.length >= 2) {
      ctx.drawImage(props[0], viewW * 0.1, floorY - 9, 12, 9);
      ctx.drawImage(props[1], viewW * 0.56, floorY - 8, 12, 8);
      ctx.drawImage(props[0], viewW * 0.72, floorY - 9, 12, 9);
    }

    // Elevated moss island with glowing relic
    const islandX = Math.round(viewW * 0.15);
    const islandY = floorY - 50;
    for (let i = 0; i < 4; i++) {
      ctx.drawImage(wt.top, islandX + i * 16, islandY, 16, 16);
    }
    const bob = reducedMotion ? 0 : Math.sin(this.time * 3.5) * 3;
    const rcx = islandX + 32;
    const rcy = islandY - 12 + bob;
    const rg = ctx.createRadialGradient(rcx, rcy, 1, rcx, rcy, 16);
    rg.addColorStop(0, 'rgba(141, 255, 87, 0.55)');
    rg.addColorStop(1, 'rgba(141, 255, 87, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(rcx, rcy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(this.atlas.relic, rcx - 6, rcy - 6, 12, 12);

    // Exit portal shimmering on right
    renderPortal(ctx, Math.round(viewW * 0.82), floorY - 24, 0, 0, this.time, world.accent, false);

    // Animated spikes popping playfully on the left-center
    const spikeUp = Math.sin(this.time * 2.2) > 0.25;
    if (spikeUp) {
      ctx.drawImage(this.atlas.spikes.forest.up, Math.round(viewW * 0.36), floorY - 16, 16, 16);
      ctx.drawImage(this.atlas.spikes.forest.up, Math.round(viewW * 0.36) + 16, floorY - 16, 16, 16);
    }

    // Hero Pip running & hopping happily across the stage!
    const cycle = reducedMotion ? 0.22 : (this.time * 0.22) % 1;
    const heroX = -20 + cycle * (viewW + 40);
    const nearSpike = Math.abs(heroX - viewW * 0.38) < 28;
    const jumpArc = nearSpike ? Math.sin(((heroX - (viewW * 0.38 - 28)) / 56) * Math.PI) * 32 : 0;
    const heroY = floorY - 15 - Math.max(0, jumpArc);

    // Soft hero aura
    const hg = ctx.createRadialGradient(heroX + 8, heroY + 8, 2, heroX + 8, heroY + 8, 18);
    hg.addColorStop(0, 'rgba(141, 255, 87, 0.28)');
    hg.addColorStop(1, 'rgba(141, 255, 87, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(heroX + 8, heroY + 8, 18, 0, Math.PI * 2);
    ctx.fill();

    const frame = jumpArc > 4 ? 'jump' : `run${Math.floor(this.time * 9) % 4}`;
    ctx.drawImage(this.atlas.hero[frame], heroX, heroY, 16, 16);
  }
}
