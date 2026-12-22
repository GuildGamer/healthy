import { darkColors, lightColors } from '@product/brand';
import { render, screen } from '@testing-library/react-native';
import { useRef } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { ThemeProvider } from '@/theme';
import {
  InlineNotice,
  type InlineNoticePlacement,
  type InlineNoticeTone,
  splitNotice,
} from './InlineNotice';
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

  it.each<InlineNoticeTone>(['error', 'warning', 'quiet'])(
    'sits on a plain surface, never a tinted one (%s)',
    (tone) => {
      const style = renderNotice(tone);
      expect([darkColors.surfaceRaised, lightColors.surface]).toContain(style.backgroundColor);
    },
  );

  it('holds the action it is about', () => {
    render(
      <ThemeProvider>
        <InlineNotice
          message="Couldn’t start your membership. Nothing was charged."
          placement="action"
          tone="error"
        >
          <Text>Try again</Text>
        </InlineNotice>
      </ThemeProvider>,
    );
    expect(screen.getByText('Try again')).toBeOnTheScreen();
  });

  it('keeps the message in the text colour, whatever the tone', () => {
    renderNotice('error');
    const text = StyleSheet.flatten(screen.getByText('Couldn’t reach Beatset.').props.style);
    expect([darkColors.text, lightColors.text]).toContain(text.color);
  });
});

describe('splitNotice', () => {
  it('leads with the first sentence and keeps the rest as the body', () => {
    expect(splitNotice('Couldn’t start your membership. Nothing was charged. Try again.')).toEqual({
      title: 'Couldn’t start your membership.',
      body: 'Nothing was charged. Try again.',
    });
  });

  it('keeps a single sentence whole', () => {
    expect(splitNotice('That code has expired.')).toEqual({
      title: 'That code has expired.',
      body: '',
    });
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
