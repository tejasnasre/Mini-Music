import type { ReactNode } from "react";
import { View, useWindowDimensions, type DimensionValue } from "react-native";
import { Skeleton } from "heroui-native/skeleton";

/** Placeholders with the size and spacing of the real content, so nothing jumps when it arrives. */

function Bone({ width, height, radius = 6 }: { width: DimensionValue; height: number; radius?: number }) {
  return (
    <Skeleton
      variant="pulse"
      className="bg-white/10"
      style={{ width, height, borderRadius: radius, flexShrink: 0 }}
    />
  );
}

const times = (count: number, render: (index: number) => ReactNode) =>
  Array.from({ length: count }, (_, i) => render(i));

/** Screen readers hear one "Loading" instead of a pile of empty boxes. */
function Loading({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <View
      accessible
      accessibilityLabel="Loading"
      accessibilityState={{ busy: true }}
      pointerEvents="none"
      className={className}
    >
      {children}
    </View>
  );
}

function Row({ cover, radius = 12 }: { cover: number; radius?: number }) {
  return (
    <View className="flex-row items-center py-2">
      <Bone width={cover} height={cover} radius={radius} />
      <View className="flex-1 ml-4 gap-2.5">
        <Bone width="65%" height={14} />
        <Bone width="40%" height={11} />
      </View>
    </View>
  );
}

function Card({ width, height = width, lines = 0 }: { width: number; height?: number; lines?: 0 | 1 | 2 }) {
  return (
    <View className="gap-2.5">
      <Bone width={width} height={height} radius={18} />
      {lines > 0 && <Bone width={width * 0.8} height={13} />}
      {lines > 1 && <Bone width={width * 0.5} height={11} />}
    </View>
  );
}

function Shelf({ gap = 14, children }: { gap?: number; children: ReactNode }) {
  return (
    <View className="mb-7">
      <View className="px-5 mb-4">
        <Bone width={180} height={24} radius={8} />
      </View>
      <View className="flex-row px-5 overflow-hidden" style={{ gap }}>
        {children}
      </View>
    </View>
  );
}

export function HomeSkeleton({ cardWidth }: { cardWidth: number }) {
  return (
    <Loading>
      <Shelf>{times(5, (i) => <Card key={i} width={84} lines={1} />)}</Shelf>
      <Shelf gap={12}>
        {times(2, (i) => <Card key={i} width={cardWidth} height={cardWidth * 0.68} />)}
      </Shelf>
      <View className="px-5">{times(4, (i) => <Row key={i} cover={58} />)}</View>
    </Loading>
  );
}

export function RowsSkeleton({ cover = 58, round = false }: { cover?: number; round?: boolean }) {
  return <Loading>{times(8, (i) => <Row key={i} cover={cover} radius={round ? cover / 2 : 12} />)}</Loading>;
}

export function GridSkeleton({ cardWidth }: { cardWidth: number }) {
  return (
    <Loading className="flex-row flex-wrap justify-between gap-y-5">
      {times(6, (i) => <Card key={i} width={cardWidth} lines={2} />)}
    </Loading>
  );
}

export function CollectionSkeleton() {
  return (
    <Loading className="flex-1 px-6 overflow-hidden">
      <View className="items-center gap-3 mb-5">
        <Bone width={200} height={200} radius={18} />
        <Bone width={150} height={14} />
        <Bone width={90} height={11} />
        <View className="mt-2">
          <Bone width={220} height={44} radius={22} />
        </View>
      </View>
      {times(6, (i) => <Row key={i} cover={58} />)}
    </Loading>
  );
}

export function ArtistSkeleton({ heroHeight }: { heroHeight: number }) {
  return (
    <Loading className="flex-1 overflow-hidden">
      <View style={{ height: heroHeight }} className="bg-field-background justify-end px-6 pb-14 gap-3">
        <Bone width="60%" height={44} radius={10} />
        <Bone width="40%" height={13} />
      </View>
      <View
        className="-mt-9 bg-background px-5 pt-6"
        style={{ borderTopLeftRadius: 36, borderTopRightRadius: 36 }}
      >
        <View className="flex-row gap-3 mb-7">
          <View className="flex-1"><Bone width="100%" height={48} radius={24} /></View>
          <View className="flex-1"><Bone width="100%" height={48} radius={24} /></View>
        </View>
        {times(5, (i) => <Row key={i} cover={52} />)}
      </View>
    </Loading>
  );
}

const LYRIC_WIDTHS = [0.7, 0.5, 0.8, 0.6, 0.4, 0.75, 0.55];

export function LyricsSkeleton() {
  const { width } = useWindowDimensions();
  return (
    <Loading className="flex-1 px-7 pt-6 gap-6 overflow-hidden">
      {LYRIC_WIDTHS.map((w) => <Bone key={w} width={(width - 56) * w} height={24} radius={8} />)}
    </Loading>
  );
}
