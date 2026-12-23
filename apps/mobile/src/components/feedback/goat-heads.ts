/**
 * The goat's head and shoulders, for feedback: he shows the feeling, the words
 * stay plain. Transparent, 330 x 300 (the worried goat standing: 600 x 669, 3x its 190 pt on the Load failed card).
 */
export const GOAT_HEADS = {
  /** Error: the input is wrong or the action was refused. */
  shook: require('../../../assets/mascot/heads/goat-head-shook.webp'),
  /** Warning: something runs out or needs attention soon. */
  focus: require('../../../assets/mascot/heads/goat-head-focus.webp'),
  /** Connection: nothing the person did was wrong. */
  sleepy: require('../../../assets/mascot/heads/goat-head-sleepy.webp'),
  /** Something worked: the toast. */
  joy: require('../../../assets/mascot/heads/goat-head-joy.webp'),
  happy: require('../../../assets/mascot/heads/goat-head-happy.webp'),
  worried: require('../../../assets/mascot/heads/goat-head-worried.webp'),
} as const;

/** The worried goat standing, for the Load failed card. No shadow in the image: the card draws it on the floor. */
export const GOAT_WORRIED_BODY = require('../../../assets/mascot/heads/goat-worried-body.webp');

/** Width / height of the head images. */
export const GOAT_HEAD_ASPECT = 330 / 300;
/** Width / height of the standing worried goat. */
export const GOAT_WORRIED_BODY_ASPECT = 600 / 669;
