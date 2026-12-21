import { darkColors, lightColors } from '@product/brand';
import { render, screen } from '@testing-library/react-native';
import { useRef } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { ThemeProvider } from '@/theme';
import { InlineNotice, type InlineNoticePlacement, type InlineNoticeTone } from './InlineNotice';
import { NoticeRevealProvider } from './notice-reveal';

function renderNotice(tone: InlineNoticeTone) {
  render(
    <ThemeProvider>
      <InlineNotice icon="offline" message="Couldn’t reach Beatset." testID="notice" tone={tone} />
    </ThemeProvider>,
  );
  return StyleSheet.flatten(screen.getByTestId('notice').props.style);
}

describe('InlineNotice', () => {
  it('is announced as an alert', () => {
    renderNotice('error');
    expect(screen.getByRole('alert')).toBeOnTheScreen();
  });

  it.each<[InlineNoticeTone, 'dangerSurface' | 'warningSurface' | 'surfaceRaised']>([
    ['error', 'dangerSurface'],
    ['warning', 'warningSurface'],
    ['quiet', 'surfaceRaised'],
  ])('fills a %s notice with %s', (tone, key) => {
    const style = renderNotice(tone);
    expect([darkColors[key], lightColors[key]]).toContain(style.backgroundColor);
  });

  it('keeps the message in the text colour, whatever the tone', () => {
    renderNotice('error');
    const text = StyleSheet.flatten(screen.getByText('Couldn’t reach Beatset.').props.style);
    expect([darkColors.text, lightColors.text]).toContain(text.color);
  });
});

describe('NoticeRevealProvider', () => {
  function Page({ placement, show }: { placement: InlineNoticePlacement; show: boolean }) {
    const scrollRef = useRef<ScrollView>(null);
    return (
      <ScrollView ref={scrollRef} testID="page">
        <NoticeRevealProvider scrollRef={scrollRef}>
          <Text>Log in</Text>
          {show ? (
            <InlineNotice
              icon="offline"
              message="Couldn’t reach Beatset."
              placement={placement}
              tone="quiet"
            />
          ) : null}
        </NoticeRevealProvider>
      </ScrollView>
    );
  }

  function renderPage(placement: InlineNoticePlacement) {
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {});
    // The ScrollView mock shares one function across tests: start from no calls.
    scrollTo.mockClear();
    const { rerender, unmount } = render(
      <ThemeProvider>
        <Page placement={placement} show={false} />
      </ThemeProvider>,
    );
    rerender(
      <ThemeProvider>
        <Page placement={placement} show />
      </ThemeProvider>,
    );
    return { scrollTo, unmount };
  }

  afterEach(() => jest.restoreAllMocks());

  it('scrolls the page to a notice that appears at the top', () => {
    const { scrollTo, unmount } = renderPage('top');
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ y: 0 }));
    unmount();
  });

  it('leaves the page where it is for a notice beside its action', () => {
    const { scrollTo, unmount } = renderPage('action');
    expect(scrollTo).not.toHaveBeenCalled();
    unmount();
  });
});
