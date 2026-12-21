import { duration, spacing } from '@product/brand';
import { type ReactNode, useEffect, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NoticeRevealProvider } from '@/components/forms/notice-reveal';
import { KEYBOARD_AVOIDING_BEHAVIOR } from '@/lib/keyboard-avoiding';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useThemedStyles } from '@/theme';
import { DECK_CARD_RADIUS } from './constants';
import { FooterSlotOutlet, FooterSlotProvider, useFooterSlot } from './DeckSheetFooter';
import { DeckSheetTitle } from './DeckSheetText';
import { useSheetDragToDismiss } from './useSheetDragToDismiss';

const SHEET_ENTRY_OFFSET = 480;
const SHEET_ENTRY_MS = duration.sheetIn;
/** Dimmed page left showing above a full sheet, so it still reads as a sheet you can dismiss. */
const SHEET_TOP_CLEARANCE = 24;
const SHEET_SIDE_PADDING = 22;
/** Grabber-only header still needs a real drag zone when no title is set. */
const HEADER_MIN_HEIGHT = 32;

interface DeckSheetProps {
  /** A tap on the dimmed page or a pull down; omit while the sheet must stay, such as mid-save. */
  onDismiss?: () => void;
  children: ReactNode;
  /**
   * Pinned under the content, such as Done, so it stays in view when a long
   * list scrolls. Content can pin its own action with `DeckSheetFooter`.
   */
  footer?: ReactNode;
  /** Fixed above the scroll, so a pull on the title closes the sheet. */
  title?: string;
  testID?: string;
}

/** Slides up over Today for an act that needs a few numbers, and goes away when saved. */
export function DeckSheet({ onDismiss, children, footer = null, title, testID }: DeckSheetProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const isReduceMotionEnabled = useReduceMotion();
  const scrollRef = useRef<ScrollView>(null);
  const entry = useRef(new Animated.Value(isReduceMotionEnabled ? 0 : SHEET_ENTRY_OFFSET)).current;
  const drag = useSheetDragToDismiss({ onDismiss, isReduceMotionEnabled });
  const translateY = useRef(Animated.add(entry, drag.dragY)).current;
  const footerSlot = useFooterSlot();

  useEffect(() => {
    if (isReduceMotionEnabled) {
      entry.setValue(0);
      return;
    }

    Animated.timing(entry, {
      toValue: 0,
      duration: SHEET_ENTRY_MS,
      useNativeDriver: true,
    }).start();
  }, [entry, isReduceMotionEnabled]);

  return (
    <KeyboardAvoidingView
      behavior={KEYBOARD_AVOIDING_BEHAVIOR}
      keyboardVerticalOffset={insets.top}
      style={styles.screen}
    >
      <Pressable
        accessibilityLabel="Close"
        accessibilityRole="button"
        disabled={!onDismiss}
        onPress={onDismiss}
        style={styles.scrim}
        testID="deck-sheet-scrim"
      />
      <Animated.View
        style={[
          styles.sheet,
          {
            marginTop: insets.top + SHEET_TOP_CLEARANCE,
            paddingBottom: insets.bottom + spacing.md,
            transform: [{ translateY }],
          },
        ]}
        testID={testID}
      >
        <View {...drag.panHandlers} style={styles.header} testID="deck-sheet-header">
          <View style={styles.grabber} />
          {title ? <DeckSheetTitle>{title}</DeckSheetTitle> : null}
        </View>
        <FooterSlotProvider value={footerSlot}>
          <ScrollView
            alwaysBounceVertical={false}
            bounces={false}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            ref={scrollRef}
            style={styles.body}
            testID="deck-sheet-content"
          >
            <NoticeRevealProvider scrollRef={scrollRef}>{children}</NoticeRevealProvider>
          </ScrollView>
        </FooterSlotProvider>
        {footer ? (
          <View style={styles.footer}>{footer}</View>
        ) : (
          <FooterSlotOutlet
            slot={footerSlot}
            wrap={(slotted) => (
              <View style={styles.footer} testID="deck-sheet-footer">
                {slotted}
              </View>
            )}
          />
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    scrim: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: theme.colors.scrim,
    },
    sheet: {
      flexShrink: 1,
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: DECK_CARD_RADIUS,
      borderTopRightRadius: DECK_CARD_RADIUS,
      paddingTop: 10,
    },
    header: {
      minHeight: HEADER_MIN_HEIGHT,
      paddingHorizontal: SHEET_SIDE_PADDING,
    },
    grabber: {
      alignSelf: 'center',
      width: 38,
      height: 5,
      borderRadius: 3,
      backgroundColor: theme.colors.border,
      marginBottom: spacing.md,
    },
    body: {
      flexGrow: 0,
      flexShrink: 1,
    },
    content: {
      paddingHorizontal: SHEET_SIDE_PADDING,
    },
    footer: {
      paddingHorizontal: SHEET_SIDE_PADDING,
    },
  });
