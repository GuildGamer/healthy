import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet, View } from 'react-native';
import type { SharePoster } from '@/components/challenges/types/share-poster';
import { SetSharePager } from './SetSharePager';

jest.mock('@/components/matches/share-destination', () => ({
  openShareDestination: jest.fn(async () => undefined),
}));

const poster: SharePoster = {
  kind: 'strength',
  label: 'Do 20 push-ups',
  value: '22',
  unit: 'push-ups',
  when: '2026-10-20T09:15:00.000Z',
};

const clip = { playUri: 'file:///clip.mp4', shareUri: 'file:///clip.mp4' };

/** One card and the gap after it. */
const STEP = Math.min((Dimensions.get('window').width * 276) / 390, 420) + 14;

type PagerProps = Extract<Parameters<typeof SetSharePager>[0], { poster: SharePoster }>;

function renderPager(extras: Partial<PagerProps> = {}) {
  return render(
    <SetSharePager
      caption="caption"
      clip={null}
      poster={poster}
      renderVideo={() => <View testID="clip-video" />}
      runLine={null}
      {...extras}
    />,
  );
}

const hidden = { includeHiddenElements: true };
const colourRow = () => screen.getByTestId('share-colour-row', hidden);
const colourRowOpacity = () => Number(StyleSheet.flatten(colourRow().props.style).opacity);
const isOn = (testID: string) => screen.getByTestId(testID).props.accessibilityState.selected;
const pageColour = (testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID, hidden).props.style).backgroundColor;

function scrollTo(page: number) {
  fireEvent.scroll(screen.getByTestId('share-pager-list'), {
    nativeEvent: { contentOffset: { x: STEP * page, y: 0 } },
  });
}

describe('SetSharePager', () => {
  it('opens on the ticket with its colours ready', () => {
    renderPager();

    expect(isOn('share-page-name-ticket')).toBe(true);
    expect(colourRowOpacity()).toBe(1);
    expect(screen.getByTestId('share-card-ticket')).toBeOnTheScreen();
    expect(screen.getAllByLabelText('22 push-ups').length).toBeGreaterThan(0);
  });

  it('follows a swipe, and goes where a name is tapped', () => {
    renderPager();

    scrollTo(1);
    expect(isOn('share-page-name-stickers')).toBe(true);

    fireEvent.press(screen.getByTestId('share-page-name-frontPage'));
    expect(isOn('share-page-name-frontPage')).toBe(true);
  });

  it('does not flicker through the cards between when a name is tapped', () => {
    renderPager();
    fireEvent.press(screen.getByTestId('share-page-name-frontPage'));

    scrollTo(0.6);
    expect(isOn('share-page-name-frontPage')).toBe(true);
    scrollTo(2);
    scrollTo(1);
    expect(isOn('share-page-name-stickers')).toBe(true);
  });

  it('keeps a colour for each card, and sends the one on screen', () => {
    renderPager();

    fireEvent.press(screen.getByLabelText('Violet'));
    expect(pageColour('share-card-ticket')).toBe('#6B4FD8');
    expect(pageColour('share-card-capture')).toBe('#6B4FD8');

    scrollTo(1);
    expect(pageColour('share-card-capture')).toBe('#F27DB0');
    fireEvent.press(screen.getByLabelText('Yellow and red'));
    expect(pageColour('share-card-stickers')).toBe('#FFD23F');

    scrollTo(0);
    expect(pageColour('share-card-ticket')).toBe('#6B4FD8');
  });

  it('counts up on the ticket after a set, but never in the picture that is sent', () => {
    jest.useFakeTimers();
    renderPager({ isFresh: true });
    expect(screen.getAllByLabelText('22 push-ups', hidden)).toHaveLength(4);
    act(() => jest.runAllTimers());
    jest.useRealTimers();
  });
});

describe('SetSharePager with a clip', () => {
  it('leads with the video and keeps colours out of reach there', () => {
    renderPager({ clip });

    expect(isOn('share-page-name-video')).toBe(true);
    expect(colourRowOpacity()).toBe(0);
    expect(colourRow().props.pointerEvents).toBe('none');
    expect(screen.queryByTestId('share-card-swatches')).toBeNull();
  });

  it('fades the colours in over the second half of the swipe to the ticket', () => {
    renderPager({ clip });

    scrollTo(0.5);
    expect(colourRowOpacity()).toBe(0);
    scrollTo(0.75);
    expect(colourRowOpacity()).toBeCloseTo(0.5);
    scrollTo(1);
    expect(colourRowOpacity()).toBe(1);
    expect(colourRow().props.pointerEvents).toBe('auto');
    expect(screen.getByTestId('share-card-swatches')).toBeOnTheScreen();
  });
});

describe('SetSharePager with a walk', () => {
  const walk: SharePoster = { ...poster, kind: 'walk', value: '30', unit: 'minutes walked' };
  const route = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      latitude: 6.5 + index * 0.0005,
      longitude: 3.3,
    }));

  it('puts the map on the stickers only', () => {
    renderPager({ poster: walk, routePoints: route(30) });
    expect(screen.getAllByTestId('share-card-route')).toHaveLength(1);
  });

  it('has no map when hiding the ends leaves too little', () => {
    renderPager({ poster: walk, routePoints: route(5) });
    expect(screen.queryByTestId('share-card-route')).toBeNull();
  });
});
