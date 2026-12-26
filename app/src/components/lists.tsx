import type { Ref } from "react";
import { useWindowDimensions } from "react-native";
import { LegendList, type LegendListProps, type LegendListRef } from "@legendapp/list/react-native";

/** Room under the last row for the mini player and the tabs. */
const BAR_SPACE = 192;

/**
 * Vertical list that only draws the rows near the screen and reuses them.
 * Rows are measured, because they grow with the phone's text size.
 */
export function List<T>({
  contentContainerStyle,
  ...props
}: LegendListProps<T> & { ref?: Ref<LegendListRef> }) {
  return (
    <LegendList
      recycleItems
      showsVerticalScrollIndicator={false}
      style={{ flex: 1 }}
      contentContainerStyle={[{ paddingHorizontal: 24, paddingBottom: BAR_SPACE }, contentContainerStyle]}
      {...props}
    />
  );
}

/**
 * Row of cards that scrolls sideways. Its height is worked out from the card,
 * so the page below doesn't jump when the first cards are measured.
 */
export function CardRow<T>({
  cardWidth,
  cardHeight = cardWidth,
  lines = 0,
  gap = 14,
  ...props
}: LegendListProps<T> & {
  cardWidth: number;
  cardHeight?: number;
  /** Lines of text under the picture */
  lines?: 0 | 1 | 2;
  gap?: number;
}) {
  const { fontScale } = useWindowDimensions();
  const text = lines ? 8 + (lines === 2 ? 38 : 20) * fontScale : 0;
  return (
    <LegendList
      horizontal
      recycleItems
      showsHorizontalScrollIndicator={false}
      estimatedItemSize={cardWidth + gap}
      style={{ height: Math.ceil(cardHeight + text), flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap }}
      {...props}
    />
  );
}
