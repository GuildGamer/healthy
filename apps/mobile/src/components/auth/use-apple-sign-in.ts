import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { isAppleSignInEnabled } from '@/lib/apple-sign-in-enabled';
import { signInWithAppleIdToken, waitForSession } from '@/lib/auth-client';
import { saveLastSignInMethod } from '@/lib/last-sign-in-method';
import { CONNECTION_FAILED_MESSAGE } from './constants/auth-messages';

const APPLE_FAILED_MESSAGE = 'Couldn’t continue with Apple. Try again, or use email.';
const APPLE_CANCELLED_CODE = 'ERR_REQUEST_CANCELED';

/** Native Sign in with Apple for the front door (iOS only). */
export function useAppleSignIn(onSignedIn: () => Promise<void> | void) {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios' || !isAppleSignInEnabled(Constants.expoConfig?.extra)) {
      return;
    }

    let isActive = true;
    void AppleAuthentication.isAvailableAsync()
      .then((available) => {
        if (isActive) {
          setIsAvailable(available);
        }
      })
      .catch(() => {
        if (isActive) {
          setIsAvailable(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  async function start() {
    if (isPending || !isAvailable) {
      return;
    }

    setIsPending(true);
    setErrorMessage(null);
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        setErrorMessage(APPLE_FAILED_MESSAGE);
        return;
      }

      const { error } = await signInWithAppleIdToken({
        identityToken: credential.identityToken,
        fullName: credential.fullName,
      });
      if (error) {
        setErrorMessage(APPLE_FAILED_MESSAGE);
        return;
      }

      if (!(await waitForSession())) {
        setErrorMessage(APPLE_FAILED_MESSAGE);
        return;
      }

      await saveLastSignInMethod('apple');
      await onSignedIn();
    } catch (error) {
      if (isAppleCancelError(error)) {
        return;
      }
      setErrorMessage(CONNECTION_FAILED_MESSAGE);
    } finally {
      setIsPending(false);
    }
  }

  return { start, isAvailable, isPending, errorMessage };
}

function isAppleCancelError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const code = 'code' in error ? error.code : undefined;
  return code === APPLE_CANCELLED_CODE;
}
