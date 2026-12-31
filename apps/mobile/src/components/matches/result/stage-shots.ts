import type { WinBurstShot } from '@/components/celebration';
import { BEAT_MS } from '@product/brand';

/** Up from behind the winner's block, then in from both sides as they land. */
export function winShots({
  winner,
  width,
  sideY,
}: {
  winner: { x: number; y: number };
  width: number;
  sideY: number;
}): WinBurstShot[] {
  return [
    { ...winner, aim: -90, spread: 46, count: 76, speed: [800, 2450], delayMs: 0 },
    { x: -6, y: sideY, aim: -62, spread: 22, count: 20, speed: [1250, 2350], delayMs: BEAT_MS },
    {
      x: width + 6,
      y: sideY,
      aim: -118,
      spread: 22,
      count: 20,
      speed: [1250, 2350],
      delayMs: BEAT_MS,
    },
  ];
}

/** A smaller one from behind the badge as it lands. */
export function badgeShots(center: { x: number; y: number }): WinBurstShot[] {
  return [
    { ...center, aim: -90, spread: 110, count: 26, speed: [500, 1250], delayMs: 0 },
    { ...center, aim: 90, spread: 90, count: 10, speed: [300, 800], delayMs: 0 },
  ];
}
