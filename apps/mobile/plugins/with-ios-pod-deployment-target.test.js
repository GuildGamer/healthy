const { injectPodDeploymentTarget, MARKER } = require('./with-ios-pod-deployment-target');

const SAMPLE_PODFILE = `platform :ios, podfile_properties['ios.deploymentTarget'] || '15.1'

target 'Beatset' do
  post_install do |installer|
    react_native_post_install(
      installer,
      config[:reactNativePath],
      :mac_catalyst_enabled => false,
      :ccache_enabled => ccache_enabled?(podfile_properties),
    )
  end
end
`;

describe('injectPodDeploymentTarget', () => {
  it('appends a post_integrate hook that raises low pod deployment targets', () => {
    const result = injectPodDeploymentTarget(SAMPLE_PODFILE);

    expect(result).toContain(MARKER);
    expect(result).toContain('post_integrate do |installer|');
    expect(result).toContain("properties['ios.deploymentTarget'] || '15.1'");
    expect(result).toContain("config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = deployment_target");
    expect(result).toContain('IPHONEOS_DEPLOYMENT_TARGET\\s*=\\s*(\\S+)');
    expect(result.indexOf('post_integrate')).toBeGreaterThan(result.indexOf('post_install'));
    expect(result).toContain('react_native_post_install(');
  });

  it('leaves exactly one hook when applied twice', () => {
    const once = injectPodDeploymentTarget(SAMPLE_PODFILE);
    const twice = injectPodDeploymentTarget(once);

    expect(twice).toBe(once);
    expect(twice.split(MARKER)).toHaveLength(2);
  });
});
