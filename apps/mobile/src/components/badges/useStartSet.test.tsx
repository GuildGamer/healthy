import type { MatchMetric } from '@product/contract';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Stack, Tabs, type Href } from 'expo-router';
import { act, renderRouter, testRouter } from 'expo-router/testing-library';
import { Pressable, Text } from 'react-native';
import { TODAY_HREF } from './start-set-href';
import { useStartSet } from './useStartSet';

const mockStartSetHref = jest.fn<Promise<Href>, [MatchMetric | null]>();

jest.mock('./start-set-href', () => {
  const actual = jest.requireActual<typeof import('./start-set-href')>('./start-set-href');
  return {
    ...actual,
    startSetHref: (metric: MatchMetric | null) => mockStartSetHref(metric),
  };
});

function BadgeSheet() {
  const startSet = useStartSet('pushups');

  return (
    <Pressable accessibilityRole="button" onPress={() => void startSet()} testID="start-set">
      <Text>Start a set</Text>
    </Pressable>
  );
}

function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="badges/index" />
      <Stack.Screen name="badges/[id]" options={{ presentation: 'formSheet' }} />
      <Stack.Screen name="challenge/[challengeId]/index" />
    </Stack>
  );
}

function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="profile" options={{ title: 'You' }} />
    </Tabs>
  );
}

const SCREENS = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': () => <Text testID="today-screen">Today deck</Text>,
  '(tabs)/profile': () => <Text testID="you-screen">You page</Text>,
  'badges/index': () => <Text testID="badge-book">Badge book</Text>,
  'badges/[id]': BadgeSheet,
  'challenge/[challengeId]/index': () => <Text testID="challenge-screen">Challenge</Text>,
};

/** Expo Router keeps the app stack under a `__root` route. */
function stackRouteNames(state: ReturnType<ReturnType<typeof renderRouter>['getRouterState']>): string[] {
  if (!state) {
    return [];
  }

  const root = state.routes.find((route) => route.name === '__root');
  const stack = root?.state ?? state;
  return (stack.routes ?? []).map((route) => route.name);
}

function focusedTab(state: ReturnType<ReturnType<typeof renderRouter>['getRouterState']>): string | undefined {
  if (!state) {
    return undefined;
  }

  const root = state.routes.find((route) => route.name === '__root');
  const stack = root?.state ?? state;
  const tabs = stack.routes?.find((route) => route.name === '(tabs)')?.state;
  const index = tabs?.index ?? 0;
  return tabs?.routes?.[index]?.name;
}

async function openSheetFromYou() {
  const rendered = renderRouter(SCREENS, { initialUrl: '/profile' });
  await act(async () => undefined);
  testRouter.push('/badges');
  testRouter.push('/badges/first-steps');
  return rendered;
}

function startSetButton() {
  return screen.getByTestId('start-set');
}

describe('useStartSet', () => {
  beforeEach(() => {
    mockStartSetHref.mockReset();
  });

  it('returns to the existing Today tab instead of opening a second copy', async () => {
    mockStartSetHref.mockResolvedValue(TODAY_HREF);
    const rendered = await openSheetFromYou();

    expect(screen.getByText('Start a set')).toBeOnTheScreen();
    fireEvent.press(startSetButton());

    await waitFor(() => expect(screen.getByTestId('today-screen')).toBeOnTheScreen());

    const state = rendered.getRouterState();
    expect(stackRouteNames(state)).toEqual(['(tabs)']);
    expect(focusedTab(state)).toBe('index');
    expect(screen.queryByTestId('you-screen')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('badge-book')).not.toBeOnTheScreen();
    expect(screen.queryByText('Start a set')).not.toBeOnTheScreen();
  });

  it('replaces the sheet with a challenge, and Back shows the badge book', async () => {
    mockStartSetHref.mockResolvedValue('/challenge/pushups' as Href);
    const rendered = await openSheetFromYou();

    fireEvent.press(startSetButton());

    await waitFor(() => expect(screen.getByTestId('challenge-screen')).toBeOnTheScreen());

    expect(stackRouteNames(rendered.getRouterState())).toEqual([
      '(tabs)',
      'badges/index',
      'challenge/[challengeId]/index',
    ]);

    testRouter.back('/badges');

    await waitFor(() => expect(screen.getByTestId('badge-book')).toBeOnTheScreen());
    expect(screen.queryByTestId('challenge-screen')).not.toBeOnTheScreen();
    expect(screen.queryByText('Start a set')).not.toBeOnTheScreen();
  });

  it('does not navigate when the sheet is closed before the destination is ready', async () => {
    let finish: ((href: Href) => void) | undefined;
    mockStartSetHref.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await openSheetFromYou();

    fireEvent.press(startSetButton());
    await waitFor(() => expect(mockStartSetHref).toHaveBeenCalledTimes(1));

    testRouter.back('/badges');
    await waitFor(() => expect(screen.getByTestId('badge-book')).toBeOnTheScreen());

    finish?.(TODAY_HREF);
    await waitFor(() => expect(screen.getByTestId('badge-book')).toBeOnTheScreen());

    expect(screen.queryByTestId('today-screen')).not.toBeOnTheScreen();
    expect(screen.queryByText('Start a set')).not.toBeOnTheScreen();
  });

  it('navigates once when Start a set is pressed twice', async () => {
    mockStartSetHref.mockResolvedValue(TODAY_HREF);
    const rendered = await openSheetFromYou();

    fireEvent.press(startSetButton());
    fireEvent.press(startSetButton());

    await waitFor(() => expect(screen.getByTestId('today-screen')).toBeOnTheScreen());

    expect(mockStartSetHref).toHaveBeenCalledTimes(1);
    expect(stackRouteNames(rendered.getRouterState())).toEqual(['(tabs)']);
    expect(screen.queryByText('Start a set')).not.toBeOnTheScreen();
  });
});
