import { FORMER_MEMBER_NAME } from '../constants/former-member.js';
import { firstNameFromDisplay } from './first-name.js';
import { publicNameFor } from './pseudonym.js';

export type GroupNameUser = {
  id: string;
  name?: string | null;
  profile?: { displayName?: string | null } | null;
};

/**
 * What friends see inside a group contest: the account first name.
 * A deleted member stays "Former member" so a finished board keeps that label.
 * Falls back to the leaderboard display name, then the pseudonym.
 */
export function groupNameFor(user: GroupNameUser): string {
  if (user.name?.trim() === FORMER_MEMBER_NAME) {
    return FORMER_MEMBER_NAME;
  }

  const fromAccount = firstNameFromDisplay(user.name);
  if (fromAccount) {
    return fromAccount;
  }

  return publicNameFor(user.id, user.profile?.displayName);
}
