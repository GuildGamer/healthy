import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { type AthletePalette, createAthleteRenderer } from './athlete-renderer';

const PALETTE: AthletePalette = {
  shade: '#A9B1BF',
  light: '#0B1220',
  floor: '#8D99AC',
  accent: '#1F7A4D',
  shadeOpacity: 0.42,
};
const STAGE = { width: 402, height: 523, headroom: 45 };

/** A graphics context that only notes when frames are sent and waited for. */
function createFakeGl() {
  const events: string[] = [];
  const noted: Record<string, () => void> = {
    flushEXP: () => events.push('wait'),
    clear: () => events.push('start'),
    endFrameEXP: () => events.push('send'),
  };
  const gl = new Proxy({ drawingBufferWidth: 1206, drawingBufferHeight: 1569 }, {
    get(target, name: string) {
      if (name in target) {
        return target[name as keyof typeof target];
      }
      // Constants are upper case; everything else is a call.
      return /^[A-Z]/.test(name) ? 1 : (noted[name] ?? (() => ({})));
    },
  }) as unknown as ExpoWebGLRenderingContext;
  return { gl, events };
}

describe('createAthleteRenderer', () => {
  it('waits for the last frame before it starts another, so frames never pile up', () => {
    const { gl, events } = createFakeGl();
    const renderer = createAthleteRenderer(gl, STAGE);

    renderer.draw({ motionSeconds: 1, dust: 0, driftSeconds: 0, opacity: 1 }, PALETTE);
    renderer.draw({ motionSeconds: 1.02, dust: 0, driftSeconds: 0, opacity: 1 }, PALETTE);
    renderer.clear();

    const frame = ['wait', 'start', 'send'];
    expect(events).toEqual([...frame, ...frame, ...frame]);
  });
});
