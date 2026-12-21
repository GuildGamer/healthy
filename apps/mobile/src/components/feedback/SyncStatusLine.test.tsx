import { act, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { ThemeProvider } from '@/theme';
import { SyncStatusLine, attentionSetsLabel, syncingSetsLabel } from './SyncStatusLine';

function renderLine(props: ComponentProps<typeof SyncStatusLine>) {
  return render(
    <ThemeProvider>
      <SyncStatusLine {...props} />
    </ThemeProvider>,
  );
}

describe('SyncStatusLine', () => {
  it('renders syncing, attention, and saved labels', () => {
    const { rerender } = renderLine({
      label: syncingSetsLabel(1),
      testID: 'sync-line',
      tone: 'syncing',
    });
    expect(screen.getByTestId('sync-line')).toBeTruthy();
    expect(screen.getByText('1 set syncing')).toBeTruthy();

    rerender(
      <ThemeProvider>
        <SyncStatusLine label={attentionSetsLabel(2)} testID="sync-line" tone="attention" />
      </ThemeProvider>,
    );
    expect(screen.getByText('2 sets need attention')).toBeTruthy();

    rerender(
      <ThemeProvider>
        <SyncStatusLine label="Saved" testID="sync-line" tone="saved" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Saved')).toBeTruthy();
  });

  it('holds the syncing dot still with Reduce Motion, and keeps the label', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const loop = jest.spyOn(Animated, 'loop');
    const { rerender } = renderLine({ label: syncingSetsLabel(1), tone: 'saved' });
    // Let the Reduce Motion setting arrive before syncing starts.
    await act(async () => {});
    loop.mockClear();

    rerender(
      <ThemeProvider>
        <SyncStatusLine label={syncingSetsLabel(2)} tone="syncing" />
      </ThemeProvider>,
    );

    expect(loop).not.toHaveBeenCalled();
    expect(screen.getByText('2 sets syncing')).toBeTruthy();
    jest.restoreAllMocks();
  });

  it('pulses the syncing dot when motion is allowed', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const loop = jest.spyOn(Animated, 'loop');
    renderLine({ label: syncingSetsLabel(1), tone: 'syncing' });
    await act(async () => {});

    expect(loop).toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('labels empty counts as blank', () => {
    expect(syncingSetsLabel(0)).toBe('');
    expect(attentionSetsLabel(0)).toBe('');
  });
});
