/**
 * Expo applies `expo-apple-authentication` during prebuild whenever the
 * package is installed, even if `app.config.ts` omits it. That plugin writes
 * `com.apple.developer.applesignin` after user plugins are registered.
 *
 * This mod is registered first, so it runs after that write and removes the
 * key when `EXPO_PUBLIC_APPLE_SIGN_IN=0`. The staging profile has no Sign in
 * with Apple capability, and the archive fails if the entitlement remains.
 */
const { createRunOncePlugin, withEntitlementsPlist } = require('expo/config-plugins');

const APPLE_SIGN_IN_ENTITLEMENT = 'com.apple.developer.applesignin';

/**
 * @param {Record<string, unknown> | null | undefined} entitlements
 * @returns {Record<string, unknown> | null | undefined}
 */
function stripAppleSignInEntitlement(entitlements) {
  if (entitlements == null || typeof entitlements !== 'object') {
    return entitlements;
  }
  if (!Object.prototype.hasOwnProperty.call(entitlements, APPLE_SIGN_IN_ENTITLEMENT)) {
    return entitlements;
  }
  const next = { ...entitlements };
  delete next[APPLE_SIGN_IN_ENTITLEMENT];
  return next;
}

function withStripAppleSignIn(config) {
  if (process.env.EXPO_PUBLIC_APPLE_SIGN_IN?.trim() !== '0') {
    return config;
  }
  return withEntitlementsPlist(config, (modConfig) => {
    modConfig.modResults = stripAppleSignInEntitlement(modConfig.modResults);
    return modConfig;
  });
}

module.exports = createRunOncePlugin(withStripAppleSignIn, 'with-strip-apple-sign-in', '1.0.0');
module.exports.stripAppleSignInEntitlement = stripAppleSignInEntitlement;
module.exports.APPLE_SIGN_IN_ENTITLEMENT = APPLE_SIGN_IN_ENTITLEMENT;
