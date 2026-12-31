import { ACTIVITY_CARD_COPY } from '@/components/challenges/activity-cards/card-copy';

/** Labels for the board-wide share destination row and sheet. */
export const SHARE_DEST_COPY = {
  whatsapp: 'WhatsApp',
  status: 'Status',
  instagram: 'Instagram',
  x: 'X',
  messages: 'Messages',
  copy: 'Copy link',
  overflow: 'More',
  challenge: 'Challenge',
  sheetTitle: 'Share',
  copiedLink: 'Link copied.',
  sent: 'Sent',
} as const;

/** What each page of a set's share screen is called. */
export const SHARE_PAGE_COPY = {
  video: 'Video',
  photo: 'Photo',
  ...ACTIVITY_CARD_COPY.names,
} as const;
