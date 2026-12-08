import { createHoldTimer, tickHoldTimer } from './quickpose-hold-timer';

describe('tickHoldTimer', () => {
  it('accumulates whole seconds while holding in frame', () => {
    let state = createHoldTimer();
    state = tickHoldTimer(state, {
      measure: 0.9,
      bodyInFrame: true,
      stanceOk: true,
      deltaSeconds: 0.4,
    });
    expect(state.seconds).toBe(0);
    expect(state.isHolding).toBe(true);

    state = tickHoldTimer(state, {
      measure: 0.9,
      bodyInFrame: true,
      stanceOk: true,
      deltaSeconds: 0.7,
    });
    expect(state.seconds).toBe(1);
  });

  it('keeps accruing when form coaching would previously have paused the clock', () => {
    // Form feedback is display-only and is no longer an input — this case is
    // the side-on / "straighten hips" coach that used to freeze plank seconds.
    let state = createHoldTimer();
    state = tickHoldTimer(state, {
      measure: 0.9,
      bodyInFrame: true,
      stanceOk: true,
      deltaSeconds: 1.2,
    });
    expect(state.seconds).toBe(1);
    expect(state.isHolding).toBe(true);
  });

  it('pauses when the body leaves the frame', () => {
    let state = createHoldTimer();
    state = tickHoldTimer(state, {
      measure: 0.9,
      bodyInFrame: true,
      stanceOk: true,
      deltaSeconds: 1.2,
    });
    expect(state.seconds).toBe(1);

    state = tickHoldTimer(state, {
      measure: 0.9,
      bodyInFrame: false,
      stanceOk: true,
      deltaSeconds: 1,
    });
    expect(state.seconds).toBe(1);
    expect(state.isHolding).toBe(false);
  });

  it('pauses when stance is rejected', () => {
    let state = createHoldTimer();
    state = tickHoldTimer(state, {
      measure: 0.9,
      bodyInFrame: true,
      stanceOk: true,
      deltaSeconds: 1.2,
    });
    expect(state.seconds).toBe(1);

    state = tickHoldTimer(state, {
      measure: 0.9,
      bodyInFrame: true,
      stanceOk: false,
      deltaSeconds: 1,
    });
    expect(state.seconds).toBe(1);
    expect(state.isHolding).toBe(false);
  });
});
