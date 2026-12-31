import { darkColors } from '@product/brand';
import { tonePodium } from '@/components/podium';
import { themeFor } from '@/theme';
import { groupToneFor } from '../group-tone';
import { liveBoard, standing } from '../testing/match-fixtures';
import { stageColorsFor } from './stage-colors';
import { stageMetrics, stagePeople } from './stage-poses';

const PHONES = [
  { width: 390, height: 844, insetTop: 47, insetBottom: 34 },
  { width: 375, height: 667, insetTop: 20, insetBottom: 0 },
  { width: 430, height: 932, insetTop: 59, insetBottom: 34 },
  { width: 820, height: 1180, insetTop: 24, insetBottom: 20 },
];

function people(youIndex: number, count: number, phone = PHONES[0]!) {
  const scored = Array.from({ length: count }, (_, index) =>
    standing({
      userId: `u${index}`,
      isYou: index === youIndex,
      rank: index + 1,
      score: 400 - index * 20,
    }),
  );
  const theme = themeFor('dark');
  const tone = groupToneFor(theme, liveBoard({ metric: 'pushups' }));
  const metrics = stageMetrics(phone, 54);
  return {
    metrics,
    list: stagePeople({
      scored,
      metrics,
      colors: stageColorsFor(theme, tone),
      podiumColors: tonePodium({ tone: tone.tone, fill: darkColors.background, isPale: false }),
    }),
  };
}

describe('stagePeople', () => {
  it('brings your block to the middle, in front of everyone', () => {
    const { list } = people(1, 5);
    const you = list.at(-1)!;
    expect(you.role).toBe('you');
    expect(you.place.x + you.place.width / 2).toBeCloseTo(195, 0);
    expect(you.place.width).toBeGreaterThan(you.podium.width);
  });

  it('puts the person ahead higher on the left and the one behind lower on the right', () => {
    const { list } = people(1, 3);
    const ahead = list.find((person) => person.role === 'ahead')!;
    const behind = list.find((person) => person.role === 'behind')!;
    const you = list.find((person) => person.role === 'you')!;
    expect(ahead.place.x).toBeLessThan(you.place.x);
    expect(behind.place.x).toBeGreaterThan(you.place.x);
    expect(ahead.place.top).toBeLessThan(you.place.top);
    expect(behind.place.top).toBeGreaterThan(you.place.top);
  });

  it('keeps someone lower down off screen until the board scrolls to them', () => {
    const { list } = people(4, 7);
    expect(list.map((person) => person.standing.userId).sort()).toEqual([
      'u0',
      'u1',
      'u2',
      'u3',
      'u4',
      'u5',
    ]);
    const you = list.find((person) => person.role === 'you')!;
    expect(you.podium.x).toBeGreaterThanOrEqual(390);
    for (const person of list.filter((entry) => entry.role === 'gone')) {
      expect(person.place.x + person.place.width).toBeLessThanOrEqual(0);
    }
  });

  it.each(PHONES)('stays between the title and the buttons at $width x $height', (phone) => {
    const { list, metrics } = people(1, 3, phone);
    for (const { podium, place } of list) {
      for (const pose of [podium, place]) {
        const faceTop = pose.top - 66 - pose.face * 112;
        expect(faceTop).toBeGreaterThan(metrics.titleTop + 100);
        expect(pose.top + pose.lid).toBeLessThan(metrics.floor);
      }
    }
  });
});
