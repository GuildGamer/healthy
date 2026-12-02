import { Alert, Platform } from 'react-native';
import { WALK_COPY } from '@/components/challenges/constants/doing-copy';
import type { LocationModule } from '@/lib/device-health';

/**
 * In-app explanation before the iOS Always / background location system dialog
 * (App Review 5.1.4). Android walks do not request Always.
 */
export function confirmWalkBackgroundLocationDisclosure(): Promise<boolean> {
  if (Platform.OS !== 'ios') {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    Alert.alert(WALK_COPY.backgroundLocationTitle, WALK_COPY.backgroundLocationBody, [
      {
        text: WALK_COPY.backgroundLocationSkip,
        style: 'cancel',
        onPress: () => resolve(false),
      },
      {
        text: WALK_COPY.backgroundLocationContinue,
        onPress: () => resolve(true),
      },
    ]);
  });
}

/**
 * True when Always / background location is already granted, or the walker
 * accepts the disclosure and the system grant. Never prompts on Android.
 */
export async function requestWalkBackgroundLocationIfAllowed(
  location: LocationModule,
): Promise<boolean> {
  if (Platform.OS === 'android' || !location.requestBackgroundPermissionsAsync) {
    return false;
  }

  const existing = location.getBackgroundPermissionsAsync
    ? await location.getBackgroundPermissionsAsync()
    : null;
  if (existing?.status === location.PermissionStatus.GRANTED) {
    return true;
  }
  // Already denied — do not re-prompt; foreground walk still works.
  if (existing?.status === 'denied') {
    return false;
  }

  const accepted = await confirmWalkBackgroundLocationDisclosure();
  if (!accepted) {
    return false;
  }

  try {
    const background = await location.requestBackgroundPermissionsAsync();
    return background.status === location.PermissionStatus.GRANTED;
  } catch {
    return false;
  }
}
