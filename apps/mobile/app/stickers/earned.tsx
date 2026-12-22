import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { announcementPreviewEvent } from '@/components/stickers/announcement-preview-event';
import { StickerAnnouncementScreen } from '@/components/stickers/StickerAnnouncementScreen';
import { useSession } from '@/lib/auth-client';
import {
  currentStickerAnnouncement,
  queueStickerAnnouncements,
} from '@/lib/sticker-announcement-session';

export default function StickerEarnedRoute() {
  const { data: session, isPending } = useSession();
  const { preview } = useLocalSearchParams<{ preview?: string }>();
  const isPreview = preview === '1';

  if (isPreview && !currentStickerAnnouncement()) {
    queueStickerAnnouncements([announcementPreviewEvent()], true);
  }

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (!currentStickerAnnouncement()) {
    return <Redirect href="/(tabs)" />;
  }

  return <StickerAnnouncementScreen />;
}
