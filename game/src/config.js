// Apex Circuit — tuning constants for the race.
// All speeds are pixels per second on a 1280x720 track view.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const TOTAL_LAPS = 3;

// Player car.
export const CAR_LENGTH = 30;
export const CAR_WIDTH = 16;
export const ACCEL = 260;
export const BRAKE = 520;
export const REVERSE_MAX = 90;
export const TOP_SPEED = 265;
export const OFFTRACK_TOP_SPEED = 120;
export const TURN_RATE = 2.9;
export const DRAG = 0.45;
export const OFFTRACK_DRAG = 1.6;

// Track.
export const TRACK_HALF_WIDTH = 56;
export const RUNOFF = 30;
export const GATE_RADIUS = 46;

// Race.
export const COUNTDOWN_MS = 3000;
export const RIVAL_COUNT = 3;

// Scoring: a win starts at 1000, each second over a 45s par costs 4,
// each place behind first costs 120.
export const SCORE_BASE = 1000;
export const SCORE_PAR_SECONDS = 45;
export const SCORE_PER_SECOND = 4;
export const SCORE_PER_PLACE = 120;
