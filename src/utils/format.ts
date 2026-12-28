import type { Mood, QualityTier } from '../types/profile';

export function safeHref(url = '#'): string {
  const trimmed = String(url).trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('#')
  ) {
    return trimmed;
  }
  return '#';
}

export function getMoodForLocalTime(): Mood {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'sunset';
  return 'night';
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function nextMood(current: Mood): Mood {
  if (current === 'day') return 'sunset';
  if (current === 'sunset') return 'night';
  return 'day';
}

export const MOOD_META: Record<Mood, { label: string; nextLabel: string; short: string }> = {
  day: { label: 'Golden Day', nextLabel: 'Sunset Dusk', short: 'Day' },
  sunset: { label: 'Sunset Dusk', nextLabel: 'Cozy Night', short: 'Dusk' },
  night: { label: 'Cozy Night', nextLabel: 'Golden Day', short: 'Night' }
};

export function nextQuality(current: QualityTier): QualityTier {
  if (current === 'lite') return 'balanced';
  if (current === 'balanced') return 'ultra';
  return 'lite';
}

export const QUALITY_META: Record<
  QualityTier,
  { label: string; short: string; nextLabel: string; desc: string }
> = {
  lite: {
    label: 'Lite Quality',
    short: 'Lite',
    nextLabel: 'Balanced',
    desc: 'Fastest load, lightweight lighting'
  },
  balanced: {
    label: 'Balanced Quality',
    short: 'Balanced',
    nextLabel: 'Ultra',
    desc: 'PBR maps, contact shadows & soft bloom'
  },
  ultra: {
    label: 'Ultra Quality',
    short: 'Ultra',
    nextLabel: 'Lite',
    desc: 'High-DPI, rich shadows, bloom & DoF'
  }
};
