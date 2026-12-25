import { FUNNY_DEATH_QUIPS } from '../config.js';

const SHORT_WORDS = {
  spike: ['OUCH!', 'POKE!', 'YEOW!'],
  crusher: ['BONK!', 'SQUISH!', 'FLAT!'],
  pit: ['WHOA!', 'BYE!', 'AIEEEE!'],
  saw: ['BUZZ!', 'YIKES!', 'OOF!'],
  laser: ['ZAP!', 'BZZT!', 'CRISPY!'],
  lava: ['TOASTY!', 'HOT!', 'SIZZLE!'],
  troll: ['BAITED!', 'NOPE!', 'PRANKED!'],
};

export function triggerDeathEffect(type, x, y, particles, reducedMotion = false) {
  const words = SHORT_WORDS[type] || ['OOF!', 'BONK!', 'OUCH!'];
  const word = words[Math.floor(Math.random() * words.length)];
  const quip = FUNNY_DEATH_QUIPS[Math.floor(Math.random() * FUNNY_DEATH_QUIPS.length)];

  // Funny expanding ring
  particles.spawn({
    x,
    y,
    life: 0.42,
    color: type === 'laser' ? '#4de4ff' : type === 'lava' ? '#ff9d3b' : '#8dff57',
    gravity: 0,
    shape: 'ring',
  });

  if (!reducedMotion) {
    if (type === 'laser') {
      particles.burst(x, y, 22, '#4de4ff', { speed: 120, life: 0.45, gravity: 60 });
      particles.burst(x, y, 10, '#ffffff', { speed: 95, life: 0.3, gravity: 0 });
    } else if (type === 'lava') {
      particles.burst(x, y, 20, '#ff7b3b', { speed: 100, life: 0.5, gravity: -90 });
      particles.burst(x, y, 12, '#ffd447', { speed: 80, life: 0.45, gravity: -60 });
    } else if (type === 'crusher') {
      // Wide sideways pancake splat!
      particles.burst(x, y + 4, 18, '#8dff57', {
        speed: 130,
        life: 0.42,
        gravity: 220,
        spread: 0.6,
        baseAngle: 0,
      });
      particles.burst(x, y + 4, 18, '#ffd447', {
        speed: 130,
        life: 0.42,
        gravity: 220,
        spread: 0.6,
        baseAngle: Math.PI,
      });
    } else {
      // Classic colourful confetti-like pixel pop
      particles.burst(x, y, 18, '#8dff57', { speed: 105, life: 0.52, gravity: 240 });
      particles.burst(x, y, 12, '#ff4f6d', { speed: 90, life: 0.48, gravity: 260 });
      particles.burst(x, y, 8, '#ffd447', { speed: 75, life: 0.4, gravity: 180 });
    }
  } else {
    particles.burst(x, y, 6, '#8dff57', { speed: 55, life: 0.35, gravity: 120 });
  }

  particles.floatingText(x, y - 10, word, type === 'laser' ? '#4de4ff' : '#ffd447', 0.9);
  return { word, quip };
}
