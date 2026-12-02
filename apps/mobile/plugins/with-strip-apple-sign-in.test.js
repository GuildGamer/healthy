const {
  APPLE_SIGN_IN_ENTITLEMENT,
  stripAppleSignInEntitlement,
} = require('./with-strip-apple-sign-in');

describe('stripAppleSignInEntitlement', () => {
  it('removes Sign in with Apple and leaves the other entitlements', () => {
    const result = stripAppleSignInEntitlement({
      'com.apple.developer.healthkit': true,
      [APPLE_SIGN_IN_ENTITLEMENT]: ['Default'],
    });

    expect(result).toEqual({
      'com.apple.developer.healthkit': true,
    });
  });

  it('leaves a plist that never requested Sign in with Apple', () => {
    const entitlements = { 'com.apple.developer.healthkit': true };
    expect(stripAppleSignInEntitlement(entitlements)).toBe(entitlements);
  });
});
