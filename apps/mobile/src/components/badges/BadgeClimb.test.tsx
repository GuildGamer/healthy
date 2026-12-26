import { render, screen } from '@testing-library/react-native';
import { makeMutable } from 'react-native-reanimated';
import { BadgeClimb } from './BadgeClimb';
import type { BadgeVisual } from './types';

const BADGE = { id: 'pushup_power', group: 'strength' } as BadgeVisual;

function renderClimb({ ratio, reduceMotion }: { ratio: number; reduceMotion: boolean }) {
  render(
    <BadgeClimb
      badge={BADGE}
      level={0}
      metalOpacity={makeMutable(1)}
      number="40"
      ratio={ratio}
      reduceMotion={reduceMotion}
      size={272}
      state="locked"
    />,
  );
}

describe('BadgeClimb', () => {
  it('draws the next metal and the flash where it lands', () => {
    renderClimb({ ratio: 23 / 40, reduceMotion: false });

    expect(screen.getByTestId('badge-next-rim')).toBeTruthy();
    expect(screen.getByTestId('badge-rim-flash')).toBeTruthy();
  });

  it('keeps the metal but drops the flash with Reduce Motion', () => {
    renderClimb({ ratio: 23 / 40, reduceMotion: true });

    expect(screen.getByTestId('badge-next-rim')).toBeTruthy();
    expect(screen.queryByTestId('badge-rim-flash')).toBeNull();
  });

  it('shows the plain badge when nothing has been done yet', () => {
    renderClimb({ ratio: 0, reduceMotion: false });

    expect(screen.getByTestId('badge-climb')).toBeTruthy();
    expect(screen.queryByTestId('badge-next-rim')).toBeNull();
  });
});
