import { darkDeckCards } from '@product/brand';
import type { MatchHonor } from '@product/client';
import { badgeDefinitionById, type BadgePendingEvent } from '@product/contract';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, useColorScheme } from 'react-native';
import { ThemeProvider } from '@/theme';
import { boardAccolades } from '../accolades';
import { finishers } from '../result/result-plan';
import { liveBoard, standing } from '../testing/match-fixtures';
import { AccoladeShareCard } from './AccoladeShareCard';
import { cardLabel } from './card-label';
import { placeLayout } from './place-layout';
import { PlaceShareCard } from './PlaceShareCard';
import { resultShareCards } from './result-share-cards';
import { ResultCard } from './ResultCard';

const NAMES = ['Ada', 'Kemi', 'Tunde', 'Femi', 'Bola'];

/** You at `place` of `people`, a push-up apart. */
function board(place: number, people: number, overrides: Parameters<typeof liveBoard>[0] = {}) {
  const others = [...NAMES];
  return liveBoard({
    metric: 'pushups',
    status: 'completed',
    standings: Array.from({ length: people }, (_, index) => {
      const isYou = index + 1 === place;
      const name = isYou ? 'Nurul' : others.shift()!;
      return standing({
        userId: isYou ? 'me' : name.toLowerCase(),
        displayName: name,
        isYou,
        rank: index + 1,
        score: 100 - index,
      });
    }),
    ...overrides,
  });
}

function neighbours(place: number, people: number) {
  const layout = placeLayout(finishers(board(place, people).standings))!;
  return layout.neighbours.map((row) => [row.standing.rank, row.isAhead]);
}

const comeback: MatchHonor = {
  kind: 'comeback',
  userId: 'me',
  displayName: 'Nurul',
  title: 'Comeback King!',
  proof: '5th → 2nd',
  shareText: 'Comeback King in our group on Beatset.',
  palette: 'comeback',
};

const champion = {
  id: 'e1',
  badgeId: 'champion',
  badge: badgeDefinitionById('champion')!,
  level: 0,
  sourceKind: 'match_settled',
  sourceId: 'm1',
  proofClipId: null,
  createdAt: '2026-12-08T00:00:00.000Z',
  rarity: null,
} as BadgePendingEvent;

describe('who stands beside you', () => {
  it('is whoever finished right around you', () => {
    expect(neighbours(4, 5)).toEqual([
      [3, true],
      [5, false],
    ]);
  });

  it('is second and third when you won', () => {
    expect(neighbours(1, 5)).toEqual([
      [2, false],
      [3, false],
    ]);
  });

  it('is one person when that is all there is', () => {
    expect(neighbours(5, 5)).toEqual([[4, true]]);
    expect(neighbours(1, 2)).toEqual([[2, false]]);
    expect(neighbours(1, 1)).toEqual([]);
  });
});

describe('result share cards', () => {
  it('offers the badge, then your accolades, then your place', () => {
    const other = { ...comeback, kind: 'best_set' as const, userId: 'ada', proof: '64 in one go' };
    const cards = resultShareCards(board(2, 5, { honors: [other, comeback] }), [champion]);
    expect(cards.map((card) => card.name)).toEqual(['Champion', 'Comeback King', 'You came 2nd']);
    expect(cards[1]?.caption).toBe('Comeback King in our group on Beatset.');
  });

  it('adds one card for your weeks on the podium', () => {
    const place = (week: number, rank: number) => ({ week, rank, userId: 'me', points: 9 });
    const mine = board(2, 5, {
      weekPodiums: { weekCount: 4, places: [place(1, 3), place(2, 2), place(3, 1)] },
    });
    const card = resultShareCards(mine, []).find((item) => item.kind === 'weeks')!;
    expect(card.name).toBe('Won week 3');
    expect(card.caption).toBe('I was on the podium in 3 weeks of Push-ups on Beatset.');

    render(
      <ThemeProvider>
        <ResultCard board={mine} card={card} height={375} width={300} />
      </ThemeProvider>,
    );
    expect(screen.getByText('podiums.')).toBeOnTheScreen();
    expect(screen.getByText('Week 4')).toBeOnTheScreen();
    expect(screen.queryByText(/Ada|Kemi/)).toBeNull();
  });

  it('has nothing for someone who did not score', () => {
    const quiet = board(2, 3);
    const standings = quiet.standings.map((row) => (row.isYou ? { ...row, score: 0 } : row));
    expect(resultShareCards({ ...quiet, standings }, [])).toEqual([]);
  });

  it('names you and nobody else', () => {
    const mine = board(2, 5);
    expect(cardLabel(mine)).toBe('Push-ups');
    expect(cardLabel(board(2, 2))).toBe('Push-ups, just us two');
    render(
      <ThemeProvider>
        <PlaceShareCard board={mine} height={375} width={300} />
      </ThemeProvider>,
    );

    expect(screen.getByText('Nurul')).toBeOnTheScreen();
    expect(screen.getByText('2nd')).toBeOnTheScreen();
    expect(screen.queryByText(/Ada|Kemi/)).toBeNull();
  });

  it('takes the activity’s night colour in either mode, and shows no badge', () => {
    jest.mocked(useColorScheme).mockReturnValue('light');
    const mine = board(2, 5, { metric: 'squats', honors: [comeback] });
    render(
      <ThemeProvider>
        <PlaceShareCard board={mine} height={375} width={300} />
        <AccoladeShareCard
          accolade={boardAccolades(mine)[0]!}
          board={mine}
          height={375}
          width={300}
        />
      </ThemeProvider>,
    );

    const page = (testID: string) =>
      StyleSheet.flatten(screen.getByTestId(testID).props.style).backgroundColor;
    expect(page('place-share-card')).toBe(darkDeckCards.gym);
    expect(page('accolade-share-card-comeback')).toBe(darkDeckCards.tones.gym);
    expect(screen.getByText('5th')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/badge/i)).toBeNull();
  });
});
