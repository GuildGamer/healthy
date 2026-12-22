import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { HANDOVER } from './handover-track';

const GOAT_HANDOVER = require('../../../assets/mascot/handover/goat-handover.webp');

interface HandoverGoatProps {
  scale: number;
  originY: number;
  play: boolean;
}

/** The handover clip, played once. Hidden from screen readers. Last frame is empty. */
export function HandoverGoat({ scale, originY, play }: HandoverGoatProps) {
  const [isVisible, setIsVisible] = useState(play);

  useEffect(() => {
    if (!play) {
      setIsVisible(false);
      return;
    }

    setIsVisible(true);
    const timer = setTimeout(() => setIsVisible(false), HANDOVER.goatClip.durationMs);
    return () => clearTimeout(timer);
  }, [play]);

  if (!isVisible) {
    return null;
  }

  return (
    <Image
      accessibilityElementsHidden
      autoplay
      contentFit="contain"
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      source={GOAT_HANDOVER}
      style={[
        styles.clip,
        {
          left: HANDOVER.goatClip.x * scale,
          top: originY + HANDOVER.goatClip.y * scale,
          width: HANDOVER.goatClip.width * scale,
          height: HANDOVER.goatClip.height * scale,
        },
      ]}
      testID="handover-goat"
      transition={0}
    />
  );
}

const styles = StyleSheet.create({
  clip: {
    position: 'absolute',
  },
});
