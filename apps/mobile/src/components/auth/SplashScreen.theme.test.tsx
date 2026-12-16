import { darkColors, lightColors } from '@product/brand';
import { render, screen, within } from '@testing-library/react-native';
import { StyleSheet, useColorScheme } from 'react-native';
import { Path } from 'react-native-svg';
import { ThemeProvider } from '@/theme';
import { SplashScreen } from './SplashScreen';

function renderThemedSplash() {
  render(
    <ThemeProvider>
      <SplashScreen hasNativeSplashHidden={false} isReady={false} onExited={jest.fn()} />
    </ThemeProvider>,
  );
}

function backdropColor(): unknown {
  return StyleSheet.flatten(screen.getByTestId('splash-backdrop').props.style).borderColor;
}

function wordmarkColor(): unknown {
  return within(screen.getByTestId('beatset-wordmark')).UNSAFE_getByType(Path).props.fill;
}

describe('SplashScreen appearance', () => {
  beforeEach(() => {
    jest.mocked(useColorScheme).mockReturnValue('light');
  });

  it('uses Clinic white and a dark wordmark when the phone is light', () => {
    renderThemedSplash();

    expect(backdropColor()).toBe(lightColors.background);
    expect(wordmarkColor()).toBe(lightColors.text);
  });

  it('uses Beatset night and a light wordmark when the phone is dark', () => {
    jest.mocked(useColorScheme).mockReturnValue('dark');

    renderThemedSplash();

    expect(backdropColor()).toBe(darkColors.background);
    expect(wordmarkColor()).toBe(darkColors.text);
  });
});
