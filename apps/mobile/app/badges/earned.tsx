import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScreenLoader } from '@/components/feedback';
import { announcementPreviewEvent } from '@/components/badges/announcement-preview-event';
import { BadgeAnnouncementScreen } from '@/components/badges/BadgeAnnouncementScreen';
import { useSession } from '@/lib/auth-client';
import {
  currentBadgeAnnouncement,
  queueBadgeAnnouncements,
} from '@/lib/badge-announcement-session';

export default function BadgeEarnedRoute() {
  const { data: session, isPending } = useSession();
  const { preview } = useLocalSearchParams<{ preview?: string }>();
  const isPreview = preview === '1';

  if (isPreview && !currentBadgeAnnouncement()) {
    queueBadgeAnnouncements([announcementPreviewEvent()], true);
  }

  if (isPending) {
    return <ScreenLoader />;
  }

  if (!session) {
    return <Redirect href="/login" />;
  }

  if (!currentBadgeAnnouncement()) {
    return <Redirect href="/(tabs)" />;
  }

  return <BadgeAnnouncementScreen />;
}
