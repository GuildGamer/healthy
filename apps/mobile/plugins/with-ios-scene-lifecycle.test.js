const {
  applyIosSceneManifest,
  removeLegacyWindowStartup,
  LEGACY_WINDOW_STARTUP,
  MARKER,
  SCENE_DELEGATE_SOURCE,
} = require('./with-ios-scene-lifecycle');

const APP_DELEGATE = `    bindReactNativeFactory(factory)

${LEGACY_WINDOW_STARTUP}

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
`;

describe('applyIosSceneManifest', () => {
  it('declares one window scene and leaves other keys in place', () => {
    const result = applyIosSceneManifest({ CFBundleDisplayName: 'Beatset' });

    expect(result.CFBundleDisplayName).toBe('Beatset');
    expect(result.UIApplicationSceneManifest).toEqual({
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    });
  });
});

describe('removeLegacyWindowStartup', () => {
  it('drops the window created in didFinishLaunching and keeps factory setup', () => {
    const result = removeLegacyWindowStartup(APP_DELEGATE);

    expect(result).toContain(MARKER);
    expect(result).not.toContain('UIWindow(frame: UIScreen.main.bounds)');
    expect(result).not.toContain('factory.startReactNative');
    expect(result).toContain('bindReactNativeFactory(factory)');
    expect(result).toContain('return super.application');
  });

  it('leaves the file unchanged when applied twice', () => {
    const once = removeLegacyWindowStartup(APP_DELEGATE);
    expect(removeLegacyWindowStartup(once)).toBe(once);
  });

  it('fails when the Expo template no longer matches', () => {
    expect(() => removeLegacyWindowStartup('class AppDelegate {}')).toThrow(MARKER);
  });
});

describe('SceneDelegate source', () => {
  it('starts React Native from the scene window once', () => {
    expect(SCENE_DELEGATE_SOURCE).toContain('UIWindow(windowScene: windowScene)');
    expect(SCENE_DELEGATE_SOURCE).toContain('factory.startReactNative');
    expect(SCENE_DELEGATE_SOURCE).toContain('withModuleName: "main"');
    expect(SCENE_DELEGATE_SOURCE).toContain('if let existingWindow = appDelegate.window');
    expect(SCENE_DELEGATE_SOURCE).toContain('RCTLinkingManager.application');
  });
});
