import type { Track } from '@learnstack/content';

export const TRACKS: readonly Track[] = ['foundations', 'frontend', 'backend', 'fullstack', 'ai', 'ml'];

/** Courses grouped by track, in track order; empty tracks are left out. */
export const byTrack = <T extends { track: Track }>(courses: T[]) =>
  TRACKS.map((track) => ({ track, courses: courses.filter((c) => c.track === track) })).filter((g) => g.courses.length);
