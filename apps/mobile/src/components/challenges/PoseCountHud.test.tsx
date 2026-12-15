import { render, screen } from '@testing-library/react-native';
import { PoseCountHud } from './PoseCountHud';

jest.mock('@/lib/use-reduce-motion', () => ({
  useReduceMotion: () => false,
}));

describe('PoseCountHud', () => {
  it('shows the live count against the target while short of it', () => {
    render(<PoseCountHud count={4} meta="Tracking" target={10} />);

    expect(screen.getByTestId('pose-count')).toHaveTextContent('4');
    expect(screen.getByTestId('pose-target')).toHaveTextContent('of 10');
    expect(screen.queryByTestId('pose-target-badge')).toBeNull();
  });

  it('marks the target as hit on the rep that reaches it', () => {
    render(<PoseCountHud count={10} meta="Tracking" target={10} targetPulseKey={1} />);

    expect(screen.getByTestId('pose-target-badge')).toBeOnTheScreen();
    expect(screen.getByText('Target hit')).toBeOnTheScreen();
  });

  it('keeps the target credited while extra reps stack up', () => {
    render(<PoseCountHud count={14} meta="Tracking" target={10} targetPulseKey={1} />);

    expect(screen.getByTestId('pose-count')).toHaveTextContent('14');
    expect(screen.getByText('Target hit · +4')).toBeOnTheScreen();
  });

  it('drops the target readout for untargeted match sessions', () => {
    render(<PoseCountHud count={14} meta={null} target={0} />);

    expect(screen.getByTestId('pose-count')).toHaveTextContent('14');
    expect(screen.queryByTestId('pose-target-badge')).toBeNull();
    expect(screen.queryByTestId('pose-status')).toBeNull();
  });
});