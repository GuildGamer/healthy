import type { GlucoseContext } from '@product/client';

export const SAVE_OFFLINE_MESSAGE =
  'That didn’t save. Your numbers are still here, so try again when you’re back online.';
export const SAVE_FAILED_MESSAGE = 'That didn’t save. Your numbers are still here, so try again.';
export const SAVE_QUEUED_OFFLINE_MESSAGE = 'We’ll save this set when you’re back online.';
export const SAVE_RETRY_LABEL = 'Try again';
export const NOT_ON_TODAY = 'This challenge isn’t on today’s list.';

export const READING_COPY = {
  bloodPressure: 'Blood pressure',
  topLabel: 'Top number',
  bottomLabel: 'Bottom number',
  addPulseOrNote: 'Add pulse or a note',
  pulsePlaceholder: 'Pulse',
  notePlaceholder: 'A note about this reading',
  saveReading: 'Save reading',
  save: 'Save',
  glucose: 'Glucose',
  glucoseUnit: 'mmol/L',
  peakFlow: 'Peak flow',
  peakFlowTitle: 'Your best of three',
  peakFlowUnit: 'L/min',
  carbs: 'Carbs',
  carbsUnit: 'grams',
  writeNote: 'Write a note instead',
  useGrams: 'Enter grams instead',
  carbsNotePlaceholder: 'Rice and beans at lunch',
  water: 'Hydration',
  waterTitle: 'How much so far?',
  waterUnit: 'glasses',
  sleep: 'Sleep',
  sleepTitle: 'Last night',
  wentToBed: 'Went to bed',
  wokeUp: 'Woke up',
  restedPrompt: 'How rested do you feel?',
  saveSleep: 'Save sleep',
  editTimes: 'Edit times',
  fromAppleHealth: 'From Apple Health',
  fromHealthConnect: 'From Health Connect',
  inBedFromAppleHealth: 'In bed · from Apple Health',
  inBedFromHealthConnect: 'In bed · from Health Connect',
  checkInDone: 'Mark as done',
} as const;

export const SLEEP_RESTED_CHOICES = [1, 2, 3, 4, 5] as const;

export const GLUCOSE_CONTEXT_CHOICES: readonly { id: GlucoseContext; label: string }[] = [
  { id: 'fasting', label: 'Fasting' },
  { id: 'before_meal', label: 'Before a meal' },
  { id: 'after_meal', label: 'After a meal' },
];

export const PHOTO_CHECK_COPY = {
  eyebrow: 'Quick photo check',
  readingSaved: 'Reading saved',
  monitorTitle: 'Show us the monitor.',
  actTitle: 'Show us you did it.',
  why: 'We check a reading now and then, so the board stays fair.',
  checkingTitle: 'Checking your photo…',
  checkingSub: 'This takes a few seconds.',
  rejectedMonitorTitle: 'We couldn’t see the monitor.',
  rejectedActTitle: 'We couldn’t see it in that photo.',
  rejectedSub: 'Your reading is still saved. Fill the frame and take another.',
  takeAnother: 'Take another',
  expiredTitle: 'Time ran out.',
  expiredSub: 'Your reading is still saved. These checks are random, so most days there isn’t one.',
  penaltyFact: 'points for this check',
  penaltyIfMissed: 'points if time runs out',
  ok: 'OK',
  allowCamera: 'Allow camera',
  cameraNeeded: 'The check needs the camera.',
  simulator: 'The camera isn’t available on a simulator.',
  closed: 'This photo check is no longer open.',
} as const;

export const WALK_COPY = {
  movement: 'Movement',
  recording: 'Recording',
  paused: 'Paused',
  goalReached: 'Goal reached',
  shortOfGoal: 'Short of the goal',
  startWalk: 'Start walk',
  finish: 'Finish',
  finishWalk: 'Finish walk',
  keepWalking: 'Keep walking',
  byHand: 'Log it by hand',
  useThis: 'Use this',
  foundOnPhone: 'Found on your phone',
  keepGoing: 'Keep going, or finish when you like.',
  locationOffTitle: 'Location is off for Beatset.',
  locationOffBody:
    'We use it to measure your walk, including after you lock the phone when you allow Always. You can turn it on in Settings.',
  backgroundLocationTitle: 'Keep measuring with the phone locked?',
  backgroundLocationBody:
    'Beatset needs Always location so a walk keeps counting after you lock the phone. A lock-screen card shows distance while you walk. You can stay on While Using instead — then keep Beatset open to measure.',
  backgroundLocationContinue: 'Continue',
  backgroundLocationSkip: 'While Using only',
  openSettings: 'Open Settings',
  distance: 'distance',
  steps: 'steps today',
  stepsUnread: 'Beatset can’t read steps on this phone.',
  pause: 'Pause',
  resume: 'Resume',
  close: 'Close',
} as const;

export const POSE_COPY = {
  stepBack: 'Step back until your whole body fits the outline',
  startsByItself: 'Counting starts when you’re in position',
  startNow: 'Start now',
  countOnly: 'Count only',
  recordSet: 'Record set',
  stop: 'Stop',
  stopRecording: 'Stop recording',
  tryAgain: 'Try again',
  notNow: 'Not now',
  saving: 'Saving your set…',
  savingProof: 'Saving your proof clip…',
  goal: 'Goal',
  proofClip: 'Proof clip',
  proofClipNote: 'Films you and the count',
  proofRecording: 'REC',
  proofHint:
    'Films you and the count. Anyone with the code can watch once the set ends. Only me keeps it on this phone.',
  proofFailed: 'Your proof clip didn’t save.',
  proofDiscardTitle: 'Discard this proof clip?',
  proofDiscardBody: 'It will be removed from this phone.',
  proofDiscardConfirm: 'Discard',
  proofDiscardCancel: 'Keep',
  proofSend: 'Send',
  proofSendWithoutCheck: 'Send without the check',
  proofGettingCodeReady: 'Getting the code ready…',
  proofPostToGroup: 'Post to group',
  proofOnGroupBoard: 'On the group board',
  proofPublishFailed: 'Could not upload the clip. Try again.',
  proofSendFailed: 'Could not send the clip. Try again.',
  proofDiscard: 'Discard',
  proofWatch: 'Watch your proof clip',
  saveToPhotos: 'Save to Photos',
  savedToPhotos: 'Saved to Photos',
  saveToPhotosFailed: 'Could not save to Photos.',
  savedAnyone: 'Saved to Photos. Anyone with the code can watch.',
  savedOnlyMe: 'Saved to Photos. Only you can watch.',
  sentAnyone: 'Sent. Anyone with the code can watch.',
  sentOnlyMe: 'Sent. Only you can watch.',
  postedToGroup: 'Posted to your group.',
  proofCodeCheckingOut: 'The code will check out in a moment.',
  proofAnyoneStatus: 'Anyone with the code',
  proofOnlyMeStatus: 'Only me',
  proofAnyoneNote: 'Anyone with the code can watch',
  proofOnlyMeNote: 'Only you can watch',
  proofExpired: 'This clip has expired.',
  proofNotOnPhone: 'This clip is no longer on this phone.',
  audienceSheetTitle: 'Who can watch your proof clips?',
  audienceSheetBody:
    'Your clip carries a code. When someone looks it up, they can watch the clip.',
  audienceAnyone: 'Anyone with the code',
  audienceOnlyMe: 'Only me',
  audienceOnlyMeSub: 'The code won’t check out for anyone else.',
  audienceDone: 'Done',
  audienceNarrowedHint:
    'New viewers can’t watch it. Copies already sent or saved stay where they are.',
  removeFromBeatset: 'Remove from Beatset',
  removeTitle: 'Remove this clip?',
  removeBody: 'Its code will show it as removed. This can’t be undone.',
  removeConfirm: 'Remove',
  removeCancel: 'Keep',
  finishingIn: (seconds: number) => `Finishing in ${seconds}…`,
  keepGoing: 'Keep going',
  clipCapped: (minutes: number, count: number) =>
    `The clip stops at ${minutes}:00. Your full count of ${count} was saved.`,
} as const;

export const ACTIVITY_COPY = {
  shareCard: 'Share card',
  notFoundTitle: 'This didn’t load.',
  notFoundBody: 'Check your connection and try again.',
  tryAgain: 'Try again',
  openHint: 'Opens what you did',
  openWithClipHint: 'Opens what you did and its proof clip',
} as const;

export const GYM_COPY = {
  /** Top-left of the selfie share, same word as the finished card. */
  shareLabel: 'Gym',
  pill: 'Gym check-in',
  hint: 'Your face, with the gym behind you',
  retake: 'Retake',
  usePhoto: 'Use photo',
  checking: 'Checking your photo…',
  rejected: 'We couldn’t see you at the gym in that one. Retake it with the gym behind you.',
  flip: 'Flip camera',
  close: 'Close camera',
} as const;

export const SHARE_COPY = {
  title: 'Share',
  share: 'Share',
  close: 'Close',
  brand: 'Beatset',
  colour: 'Colour',
  /** Label of the swatch row when the gym selfie is one of the choices. */
  background: 'Background',
  /** Accessibility label of the selfie swatch. */
  yourPhoto: 'Your photo',
  failed: 'That didn’t share. Try again.',
} as const;
