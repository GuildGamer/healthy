import { createContext, useCallback, useContext, type ReactNode, type RefObject } from 'react';
import type { ScrollView } from 'react-native';
import { useReduceMotion } from '@/lib/use-reduce-motion';

type RevealNotice = () => void;

const NoticeRevealContext = createContext<RevealNotice | null>(null);

/**
 * Lets a notice at the top of a scrolling page bring itself into view: a
 * notice that appears while the page is scrolled down scrolls it back to the
 * top, where notices sit. Wrap the ScrollView's content in this.
 */
export function NoticeRevealProvider({
  scrollRef,
  children,
}: {
  scrollRef: RefObject<ScrollView | null>;
  children: ReactNode;
}) {
  const isReduceMotionEnabled = useReduceMotion();
  const reveal = useCallback(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: !isReduceMotionEnabled });
  }, [isReduceMotionEnabled, scrollRef]);

  return <NoticeRevealContext.Provider value={reveal}>{children}</NoticeRevealContext.Provider>;
}

/** The reveal for the page this notice is on, if the page scrolls. */
export function useRevealNotice(): RevealNotice | null {
  return useContext(NoticeRevealContext);
}
