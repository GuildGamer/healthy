import type {
  AwardIntent,
  CameraSetFact,
  CameraSetHistory,
  MatchAttemptHistory,
  MatchSettledHistory,
} from '../types/sticker-award.js';
import { SQUAD_UP_MIN_ACCEPTED } from '../constants/stickers.js';
import { isCameraPoseSet } from './amount.js';
import { grantOnce } from './held.js';

export function firstRepAwards(fact: CameraSetFact, history: CameraSetHistory): AwardIntent[] {
  if (!isCameraPoseSet(fact.source, fact.metric) || !history.isFirstCameraSet) {
    return [];
  }

  const intent = grantOnce(history.held, 'first_rep');
  return intent ? [intent] : [];
}

export function gotEmAwards(history: MatchAttemptHistory): AwardIntent[] {
  if (!history.passedSomeone) {
    return [];
  }

  const intent = grantOnce(history.held, 'got_em');
  return intent ? [intent] : [];
}

export function settleFirstAwards(history: MatchSettledHistory): AwardIntent[] {
  const awards: AwardIntent[] = [];

  if (history.viewerAccepted) {
    const inTheGame = grantOnce(history.held, 'in_the_game');
    if (inTheGame) {
      awards.push(inTheGame);
    }
  }

  const hostedSquad =
    history.viewerUserId === history.hostUserId &&
    history.acceptedCount >= SQUAD_UP_MIN_ACCEPTED;
  if (hostedSquad) {
    const squadUp = grantOnce(history.held, 'squad_up');
    if (squadUp) {
      awards.push(squadUp);
    }
  }

  return awards;
}
