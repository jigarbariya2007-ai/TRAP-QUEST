import { PHYSICS } from '../config.js';

export function moveToward(current, target, maxDelta) {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

export function applyHorizontalPhysics(player, axis, dt) {
  const isIce = player.onGround && player.groundSurface === 'ice';
  const maxSpeed = PHYSICS.MAX_SPEED;
  const accel = player.onGround
    ? isIce
      ? PHYSICS.ICE_ACCEL
      : PHYSICS.GROUND_ACCEL
    : PHYSICS.AIR_ACCEL;
  const friction = player.onGround
    ? isIce
      ? PHYSICS.ICE_FRICTION
      : PHYSICS.GROUND_FRICTION
    : PHYSICS.AIR_DRAG;

  // Conveyor surface push
  let conveyorPush = 0;
  if (player.onGround && player.groundSurface === 'conveyor_r') {
    conveyorPush = PHYSICS.CONVEYOR_SPEED;
  } else if (player.onGround && player.groundSurface === 'conveyor_l') {
    conveyorPush = -PHYSICS.CONVEYOR_SPEED;
  }

  if (axis !== 0) {
    const target = axis * maxSpeed;
    // Extra turn-around snappiness on non-ice ground
    const boost = !isIce && Math.sign(player.vx) !== 0 && Math.sign(player.vx) !== axis ? 1.55 : 1;
    player.vx = moveToward(player.vx, target, accel * boost * dt);
    player.facing = axis;
  } else {
    player.vx = moveToward(player.vx, 0, friction * dt);
  }

  // Track conveyor separately so acceleration feels natural
  player.conveyorVx = conveyorPush;
}

export function applyVerticalPhysics(player, dt, jumpHeld, jumpReleased) {
  let g = player.vy < 0 ? PHYSICS.GRAVITY : PHYSICS.FALL_GRAVITY;
  if (Math.abs(player.vy) < PHYSICS.APEX_THRESHOLD && jumpHeld) {
    g *= PHYSICS.APEX_GRAVITY_MULT;
  }

  if (jumpReleased && player.vy < PHYSICS.JUMP_CUT_LIMIT) {
    player.vy *= PHYSICS.JUMP_CUT_MULT;
  }

  player.vy = Math.min(PHYSICS.MAX_FALL, player.vy + g * dt);
}
