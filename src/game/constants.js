/**
 * Oyun genelindeki sabitler, mantıksal dünya boyutları,
 * cozy renk paleti ve fizik ayarları.
 */

export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 540;
export const FIXED_DT = 1 / 60;

export const COLORS = {
  outline: '#4a3525',
  cream: '#fdf6ec',
  beige: '#f3e3cc',
  wood: '#c88d55',
  woodDark: '#9c6638',
  terracotta: '#d97352',
  terracottaLight: '#eb9475',
  softBlue: '#8fb8ca',
  softBlueLight: '#b9d6e3',
  warmYellow: '#f4d37e',
  sage: '#9ab892',
  danger: '#d9534f',
  shadow: 'rgba(74, 53, 37, 0.16)',
  sunlight: 'rgba(255, 240, 194, 0.28)',
};

export const LILY_COLORS = {
  outline: '#4a3525',
  coatBase: '#d8b384',
  coatBack: '#c49660',
  coatCream: '#f3e4cc',
  earInner: '#e39a8e',
  earInnerDeep: '#cf7d72',
  nose: '#6b4435',
  eye: '#2d1a12',
  eyeRing: '#b98b60',
  tongue: '#e57a84',
  dressBlue: '#9ec4df',
  dressWhite: '#f7fbff',
  collarRed: '#d96b52',
  collarGreen: '#7fb07c',
  collarBlue: '#6c9ec4',
  bellYellow: '#f4c95d',
};

export const SUDE_COLORS = {
  outline: '#4a3525',
  skin: '#ecc0a3',
  skinShadow: '#d9a484',
  blush: '#e59696',
  hairBase: '#6f4c32',
  hairHighlight: '#a87a4e',
  hairShadow: '#4e3320',
  eye: '#5a3822',
  lip: '#d1737c',
  gold: '#f4c95d',
  shirtCream: '#fdf6ec',
  shirtStripe: '#3e2c22',
  leggings: '#4a2c2a',
  slipper: '#f2a7b3',
};

export const EKO_COLORS = {
  outline: '#4a3525',
  tabbyBase: '#6f5d4b',
  tabbyDark: '#342b24',
  tabbyWarm: '#9a7852',
  white: '#f8f5ef',
  earInner: '#d9a49c',
  eyeGreen: '#a8c65c',
  pupil: '#1f1a16',
  nose: '#a85c4c',
};

export const PHYSICS = {
  gravity: 1550,
  maxFallSpeed: 820,
  moveSpeed: 260,
  pushSpeed: 135,
  jumpVelocity: -580,
  bounceVelocity: -820,
  groundFriction: 0.82,
  airFriction: 0.94,
  barkCooldown: 0.55,
  barkRadius: 185,
  vacuumStunDuration: 2.5,
};

export const GAME_STATES = {
  MENU: 'MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  PLAYING: 'PLAYING',
  ESCAPE: 'ESCAPE',
  WON: 'WON',
  CAUGHT: 'CAUGHT',
};
