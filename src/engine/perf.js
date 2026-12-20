// Per-preset budgets. "laptop" keeps the full look (all effects on) but draws
// at 75% resolution with a sharpen pass, a smaller live-light budget, fewer
// rain streaks and fewer animated people. (The scene pass itself can't be
// scaled alone: the wet-glass materials copy it at full canvas size.)
export const PERF = {
  low:    { ratio: .55, lights: 48,  rain: .35, ssr: .35, skinned: 12 },
  medium: { ratio: .7,  lights: 64,  rain: .5,  ssr: .4,  skinned: 18 },
  laptop: { ratio: .75, lights: 80,  rain: .6,  ssr: .45, skinned: 24 },
  high:   { ratio: 1,   lights: 128, rain: 1,   ssr: .5,  skinned: 40 },
  ultra:  { ratio: 1.5, lights: 190, rain: 1,   ssr: .5,  skinned: 40 },
};
export const perfFor = (q) => PERF[q] ?? PERF.ultra;

// Integrated GPUs (Intel, Apple, phone chips) start on laptop/low unless the
// player picked a preset in the game's settings.
export async function defaultQuality(mobile) {
  if (mobile) return 'low';
  try {
    const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    const v = (a?.info?.vendor || '').toLowerCase(), d = (a?.info?.description || a?.info?.architecture || '').toLowerCase();
    if (/intel|apple|qualcomm|arm/.test(v + ' ' + d)) return 'laptop';
  } catch { /* fall through */ }
  return 'ultra';
}
