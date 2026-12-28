import { describe, expect, it } from 'vitest';
import { quietStateFor, type QuietFacts } from './quiet-challenge.js';

const START = new Date('2027-01-01T19:00:00.000Z');
const day = (offset: number) => new Date(START.getTime() + offset * 24 * 60 * 60 * 1000);

function facts(overrides: Partial<QuietFacts> = {}): QuietFacts {
  return {
    frequency: 'daily',
    enrolledAt: START,
    lastDoneAt: null,
    askedAt: null,
    remindedAt: null,
    keptAt: null,
    isInLiveContest: false,
    isActiveElsewhere: true,
    ...overrides,
  };
}

/** Runs a member through every evening and records what was sent when. */
function simulate(input: Partial<QuietFacts>, days: number): Record<number, 'ask' | 'remind'> {
  const current = facts(input);
  const sent: Record<number, 'ask' | 'remind'> = {};
  for (let offset = 0; offset <= days; offset += 1) {
    const { due } = quietStateFor(current, day(offset));
    if (due) {
      sent[offset] = due;
      if (due === 'ask') {
        current.askedAt = day(offset);
      } else {
        current.remindedAt = day(offset);
      }
    }
  }
  return sent;
}

describe('quietStateFor', () => {
  it('leaves normal reminders alone for two weeks', () => {
    expect(quietStateFor(facts(), day(13)).isQuiet).toBe(false);
    expect(quietStateFor(facts(), day(14))).toMatchObject({
      isQuiet: true,
      due: 'ask',
      idleWeeks: 2,
    });
  });

  it('asks once, then weekly for four weeks, then monthly with the question', () => {
    expect(simulate({}, 110)).toEqual({
      14: 'ask',
      21: 'remind',
      28: 'remind',
      35: 'remind',
      42: 'remind',
      72: 'ask',
      102: 'ask',
    });
  });

  it('never suggests removing things to someone who stopped everything', () => {
    const sent = simulate({ isActiveElsewhere: false }, 110);
    expect(new Set(Object.values(sent))).toEqual(new Set(['remind']));
    expect(Object.keys(sent)).toHaveLength(7);
  });

  it('starts the weekly reminders over after "Keep it"', () => {
    const kept = facts({ askedAt: day(72), keptAt: day(72) });
    expect(quietStateFor(kept, day(78)).due).toBeNull();
    expect(quietStateFor(kept, day(79)).due).toBe('remind');
  });

  it('goes back to normal the moment they do it, and forgets the old question', () => {
    const back = facts({ askedAt: day(14), remindedAt: day(21), lastDoneAt: day(22) });
    expect(quietStateFor(back, day(23)).isQuiet).toBe(false);
    expect(quietStateFor(back, day(36)).due).toBe('ask');
  });

  it('treats an activity added back as new', () => {
    const readded = facts({ enrolledAt: day(50), askedAt: day(14), lastDoneAt: null });
    expect(quietStateFor(readded, day(51)).isQuiet).toBe(false);
  });

  it('keeps reminding about an activity in a live contest', () => {
    expect(quietStateFor(facts({ isInLiveContest: true }), day(60)).isQuiet).toBe(false);
  });

  it('waits three misses for a weekly activity', () => {
    expect(quietStateFor(facts({ frequency: 'weekly' }), day(20)).isQuiet).toBe(false);
    expect(quietStateFor(facts({ frequency: 'weekly' }), day(21)).isQuiet).toBe(true);
  });
});
