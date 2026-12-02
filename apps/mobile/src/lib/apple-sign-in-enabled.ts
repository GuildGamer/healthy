/**
 * Staging TestFlight sets `EXPO_PUBLIC_APPLE_SIGN_IN=0` before prebuild when
 * the provisioning profile has no Sign in with Apple capability. Every other
 * value, including unset, keeps the entitlement. App Review needs it while
 * Google sign-in is offered.
 *
 * `app.config.ts` inlines this check. Expo's config loader cannot require
 * this `.ts` module.
 */
export function isAppleSignInBuildEnabled(raw: string | undefined): boolean {
  return raw?.trim() !== '0';
}

/**
 * Runtime check against the value baked into `extra` at prebuild. Missing
 * means on, so an older binary does not hide the button.
 */
export function isAppleSignInEnabled(extra: unknown): boolean {
  if (extra == null || typeof extra !== 'object') {
    return true;
  }

  const value = (extra as { appleSignInEnabled?: unknown }).appleSignInEnabled;
  return value !== false && value !== '0';
}
