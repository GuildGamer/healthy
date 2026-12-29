/**
 * iOS 27 rejects a launch that still creates the UIWindow inside
 * application:didFinishLaunchingWithOptions: (UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption).
 * Expo's prebuild template does that and ships no UIApplicationSceneManifest.
 *
 * This plugin adds one window scene, leaves factory setup in the app delegate,
 * and starts React Native from SceneDelegate once the scene exists. Prebuild
 * --clean wipes ios/, so the change has to live here.
 */
const { createRunOncePlugin, withAppDelegate, withInfoPlist, withXcodeProject, IOSConfig } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const MARKER = 'beatset-scene-lifecycle';
const SCENE_DELEGATE_FILE = 'SceneDelegate.swift';

const LEGACY_WINDOW_STARTUP = `#if os(iOS) || os(tvOS)
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif`;

const SCENE_DELEGATE_SOURCE = `import Expo
import React
import UIKit

/// ${MARKER}: owns the window. UIKit instantiates this from UIApplicationSceneManifest.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene,
          let appDelegate = UIApplication.shared.delegate as? AppDelegate,
          let factory = appDelegate.reactNativeFactory
    else {
      return
    }

    if let existingWindow = appDelegate.window {
      existingWindow.windowScene = windowScene
      existingWindow.makeKeyAndVisible()
      return
    }

    let window = UIWindow(windowScene: windowScene)
    appDelegate.window = window
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: Self.launchOptions(from: connectionOptions)
    )
  }

  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    guard let url = URLContexts.first?.url else { return }
#if DEBUG
    // Through the app delegate, so expo-dev-launcher hears its own links too.
    _ = (UIApplication.shared.delegate as? AppDelegate)?
      .application(UIApplication.shared, open: url, options: [:])
#else
    _ = RCTLinkingManager.application(UIApplication.shared, open: url, options: [:])
#endif
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    _ = RCTLinkingManager.application(
      UIApplication.shared,
      continue: userActivity,
      restorationHandler: { _ in }
    )
  }

  private static func launchOptions(
    from connectionOptions: UIScene.ConnectionOptions
  ) -> [UIApplication.LaunchOptionsKey: Any]? {
    var options: [UIApplication.LaunchOptionsKey: Any] = [:]
    if let url = connectionOptions.urlContexts.first?.url {
      options[.url] = url
    }
    if let userActivity = connectionOptions.userActivities.first {
      options[.userActivityDictionary] = [
        "UIApplicationLaunchOptionsUserActivityKey": userActivity
      ]
    }
    return options.isEmpty ? nil : options
  }
}
`;

/**
 * @param {Record<string, unknown>} infoPlist
 * @returns {Record<string, unknown>}
 */
function applyIosSceneManifest(infoPlist) {
  return {
    ...infoPlist,
    UIApplicationSceneManifest: {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    },
  };
}

/**
 * Removes the template window + startReactNative block from the app delegate.
 * Factory setup stays. Throws when the template no longer matches and the
 * marker is absent, so a prebuild change cannot ship the crashing launch path.
 *
 * @param {string} contents
 * @returns {string}
 */
function removeLegacyWindowStartup(contents) {
  if (contents.includes(MARKER)) {
    return contents;
  }
  if (!contents.includes(LEGACY_WINDOW_STARTUP)) {
    throw new Error(
      `[${MARKER}] AppDelegate.swift no longer contains the Expo window startup block. Update the scene lifecycle plugin before prebuild.`,
    );
  }
  return contents.replace(
    LEGACY_WINDOW_STARTUP,
    `    // ${MARKER}: SceneDelegate creates the window and starts React Native.
#if DEBUG
    // Development builds are the exception: expo-dev-launcher stops the app
    // unless the window exists and React Native has started by the time launch
    // finishes. SceneDelegate then attaches this window to its scene.
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif`,
  );
}

/**
 * @param {import('expo/config-plugins').ExpoConfig} config
 */
function withIosSceneLifecycle(config) {
  config = withInfoPlist(config, (modConfig) => {
    modConfig.modResults = applyIosSceneManifest(modConfig.modResults);
    return modConfig;
  });

  config = withAppDelegate(config, (modConfig) => {
    if (modConfig.modResults.language !== 'swift') {
      throw new Error(`[${MARKER}] Expected a Swift AppDelegate.`);
    }
    modConfig.modResults.contents = removeLegacyWindowStartup(modConfig.modResults.contents);
    return modConfig;
  });

  config = withXcodeProject(config, (modConfig) => {
    const projectName = modConfig.modRequest.projectName;
    if (!projectName) {
      throw new Error(`[${MARKER}] iOS project name is missing.`);
    }
    const destination = path.join(modConfig.modRequest.platformProjectRoot, projectName, SCENE_DELEGATE_FILE);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, SCENE_DELEGATE_SOURCE);
    IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
      filepath: path.join(projectName, SCENE_DELEGATE_FILE),
      groupName: projectName,
      project: modConfig.modResults,
    });
    return modConfig;
  });

  return config;
}

module.exports = createRunOncePlugin(withIosSceneLifecycle, 'with-ios-scene-lifecycle', '1.0.0');
module.exports.applyIosSceneManifest = applyIosSceneManifest;
module.exports.removeLegacyWindowStartup = removeLegacyWindowStartup;
module.exports.LEGACY_WINDOW_STARTUP = LEGACY_WINDOW_STARTUP;
module.exports.MARKER = MARKER;
module.exports.SCENE_DELEGATE_SOURCE = SCENE_DELEGATE_SOURCE;
