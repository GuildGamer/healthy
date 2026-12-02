/**
 * Xcode 27 rejects pod targets whose deployment target is below iOS 15.
 * expo-build-properties sets the app target to 15.1, but SDWebImage (9.0),
 * ReactNativeMapsPrivacy (11.0), ReachabilitySwift (12.0), and RNSVGFilters
 * (12.4) still copy their podspec values into the Pods project and the
 * generated xcconfigs. This raises only the ones below the app target.
 */
const { createRunOncePlugin, withPodfile } = require('expo/config-plugins');

const MARKER = 'beatset-raise-pod-deployment-target';

const POST_INTEGRATE = `
# ${MARKER}
# Xcode 27's minimum is iOS 15. Podspecs below that fail the archive even
# when the app target is 15.1, because CocoaPods copies them into the Pods
# project and into Target Support Files xcconfigs.
post_integrate do |installer|
  properties_path = File.join(__dir__, 'Podfile.properties.json')
  properties = File.exist?(properties_path) ? JSON.parse(File.read(properties_path)) : {}
  deployment_target = properties['ios.deploymentTarget'] || '15.1'
  minimum = Gem::Version.new(deployment_target)

  below_minimum = lambda do |current|
    text = current.to_s.strip
    return true if text.empty? || text.include?('$')
    Gem::Version.new(text) < minimum
  rescue ArgumentError
    true
  end

  installer.pods_project.build_configurations.each do |config|
    current = config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
    if below_minimum.call(current)
      config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = deployment_target
    end
  end

  installer.pods_project.targets.each do |target|
    target.build_configurations.each do |config|
      current = config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
      if below_minimum.call(current)
        config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = deployment_target
      end
    end
  end
  installer.pods_project.save

  support_files = File.join(installer.sandbox.root.to_s, 'Target Support Files', '**', '*.xcconfig')
  Dir.glob(support_files).each do |xcconfig_path|
    contents = File.read(xcconfig_path)
    updated = contents.gsub(/IPHONEOS_DEPLOYMENT_TARGET\\s*=\\s*(\\S+)/) do
      current = Regexp.last_match(1)
      if below_minimum.call(current)
        "IPHONEOS_DEPLOYMENT_TARGET = #{deployment_target}"
      else
        Regexp.last_match(0)
      end
    end
    File.write(xcconfig_path, updated) if updated != contents
  end
end
`;

/**
 * Appends the post_integrate hook once. The generated Podfile already has a
 * post_install; a second post_install would replace it.
 *
 * @param {string} contents
 * @returns {string}
 */
function injectPodDeploymentTarget(contents) {
  if (contents.includes(MARKER)) {
    return contents;
  }

  return `${contents.trimEnd()}\n${POST_INTEGRATE}`;
}

function withIosPodDeploymentTarget(config) {
  return withPodfile(config, (modConfig) => {
    modConfig.modResults.contents = injectPodDeploymentTarget(modConfig.modResults.contents);
    return modConfig;
  });
}

module.exports = createRunOncePlugin(
  withIosPodDeploymentTarget,
  'with-ios-pod-deployment-target',
  '1.0.0',
);
module.exports.injectPodDeploymentTarget = injectPodDeploymentTarget;
module.exports.MARKER = MARKER;
