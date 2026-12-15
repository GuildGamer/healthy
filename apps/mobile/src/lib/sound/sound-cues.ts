export type SoundCue = 'click' | 'count' | 'go' | 'chime' | 'win' | 'day';

export const SOUND_CUES: readonly SoundCue[] = [
  'click',
  'count',
  'go',
  'chime',
  'win',
  'day',
] as const;

/** Asset sources for each cue. Required so Metro bundles them. */
export const SOUND_ASSETS: Record<SoundCue, number> = {
  click: require('../../../assets/sounds/click.m4a'),
  count: require('../../../assets/sounds/count.m4a'),
  go: require('../../../assets/sounds/go.m4a'),
  chime: require('../../../assets/sounds/chime.m4a'),
  win: require('../../../assets/sounds/win.m4a'),
  day: require('../../../assets/sounds/day.m4a'),
};
