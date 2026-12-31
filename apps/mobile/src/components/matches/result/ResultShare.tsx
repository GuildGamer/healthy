import type { MatchBoard } from '@product/client';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ShareDestinationSheet, useShareDestinations } from '@/components/share';
import type { SharePayload } from '@/components/matches/share-destination';
import { resultShareLine } from '../group-history';
import { GROUP_RECAP_CARD_WIDTH, GroupRecapCard } from '../GroupRecapCard';
import { RESULT_COPY } from '../match-copy';

/**
 * Your place as a picture. It is made before the sheet opens, so the sheet can
 * close before the phone's own share screen comes up.
 */
export function useResultShare(board: MatchBoard) {
  const [payload, setPayload] = useState<SharePayload | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const share = useShareDestinations({
    buildPayload: () => ({
      caption: resultShareLine(board),
      inviteUrl: board.inviteUrl,
      artifact: { kind: 'image' },
    }),
  });

  async function open() {
    setHasFailed(false);
    const next = await share.preparePayload();
    if (!next) {
      setHasFailed(true);
      return;
    }

    setPayload(next);
    setIsOpen(true);
  }

  const node = (
    <>
      {payload ? (
        <ShareDestinationSheet
          onClose={() => setIsOpen(false)}
          payload={payload}
          testID="match-result-share-sheet"
          title={RESULT_COPY.shareResult}
          visible={isOpen}
        />
      ) : null}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.offscreenShot}
      >
        <View collapsable={false} ref={share.shotRef}>
          <GroupRecapCard board={board} corners="square" />
        </View>
      </View>
    </>
  );

  return { open: () => void open(), isBusy: share.isBusy, hasFailed, node };
}

const styles = StyleSheet.create({
  /** Laid out off the page so it can be captured; `opacity: 0` would capture blank. */
  offscreenShot: {
    position: 'absolute',
    top: 0,
    left: -GROUP_RECAP_CARD_WIDTH * 4,
    width: GROUP_RECAP_CARD_WIDTH,
  },
});
