import { isAppleSignInBuildEnabled, isAppleSignInEnabled } from './apple-sign-in-enabled';

describe('isAppleSignInBuildEnabled', () => {
  it('stays on unless the staging build sets 0', () => {
    expect(isAppleSignInBuildEnabled(undefined)).toBe(true);
    expect(isAppleSignInBuildEnabled('')).toBe(true);
    expect(isAppleSignInBuildEnabled('1')).toBe(true);
    expect(isAppleSignInBuildEnabled(' 0 ')).toBe(false);
    expect(isAppleSignInBuildEnabled('0')).toBe(false);
  });
});

describe('isAppleSignInEnabled', () => {
  it('stays on when extra never recorded the flag', () => {
    expect(isAppleSignInEnabled(undefined)).toBe(true);
    expect(isAppleSignInEnabled({})).toBe(true);
    expect(isAppleSignInEnabled({ appleSignInEnabled: true })).toBe(true);
  });

  it('turns off only for an explicit prebuild opt-out', () => {
    expect(isAppleSignInEnabled({ appleSignInEnabled: false })).toBe(false);
    expect(isAppleSignInEnabled({ appleSignInEnabled: '0' })).toBe(false);
  });
});
