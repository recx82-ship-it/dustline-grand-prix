// Dustline Grand Prix — tuning and constants. One place for every number that
// shapes how the race feels, so the track, cars and HUD all agree on it.
export const VIEW = { w: 1280, h: 720 };

export const RACE = {
  laps: 3,
  rivals: 3,
  countdownStep: 0.8, // seconds per "3", "2", "1"
  goHold: 0.6, // seconds the GO banner stays up
};

// The circuit lives in world units; the camera follows the player car.
export const TRACK = {
  width: 100, // asphalt width in world units
  halfWidth: 50,
  carMargin: 16, // how far past the edge a car's centre may drift
  points: [
    [520, 1480], [940, 1560], [1420, 1500], [1920, 1560], [2320, 1400],
    [2520, 1080], [2360, 780], [2020, 640], [1700, 860], [1300, 580],
    [900, 700], [600, 920], [440, 1220],
  ],
  samples: 900, // resampled centreline points around the loop
  kerbEvery: 3, // draw a kerb block every N centreline samples on corners
};

export const CAR = {
  length: 46,
  width: 24,
  accel: 470, // px/s^2 on tarmac
  brake: 980,
  reverseAccel: 260,
  topSpeed: 660, // px/s on tarmac
  offTrackTopSpeed: 300,
  offTrackDrag: 1.9, // extra drag multiplier on sand
  steerRate: 2.6, // radians per second at full lock, scaled by speed
  grip: 8.5, // how fast velocity aligns with heading (drift when low)
  handbrakeGrip: 3.2,
  kmh: 0.32, // px/s -> km/h shown on the speedometer
};

// One rival per entry: a name, a colour, a silhouette accent and a skill
// multiplier that sets top speed and how late they brake.
export const RIVALS = [
  { name: 'Zola', color: '#19c2b8', dark: '#0d7a74', skill: 0.985, lateral: -24 },
  { name: 'Maren', color: '#8b5cf6', dark: '#5b34b8', skill: 0.955, lateral: 22 },
  { name: 'Kito', color: '#84cc16', dark: '#4d7c0f', skill: 0.925, lateral: 0 },
];

export const PLAYER = {
  name: 'You',
  color: '#f59e0b',
  dark: '#b45309',
  number: 7,
};

export const COLORS = {
  sand: '#c9a35f',
  sandDark: '#bd9753',
  sandLight: '#d4b273',
  asphalt: '#3d4148',
  asphaltEdge: '#2c2f35',
  kerbRed: '#d43d2a',
  kerbWhite: '#f2ede2',
  grass: '#5d7a3a',
  line: '#e8e4d8',
  hudBg: 'rgba(12, 14, 18, 0.72)',
  hudText: '#f5f1e6',
  hudDim: '#b9b2a0',
};
