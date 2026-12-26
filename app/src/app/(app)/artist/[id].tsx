import {
  View,
  Text,
  Pressable,
  TouchableOpacity,
  RefreshControl,
  Linking,
  ActivityIndicator,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useIsPlaying } from "@rntp/player";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { api } from "@/lib/api";
import { cap, compact } from "@/lib/format";
import { openCollection, startPlayback } from "@/lib/nav";
import { problemText, useBackOnline, useNeedsInternet } from "@/lib/network";
import { closeScreen, openScreen } from "@/lib/screens";
import { usePlayerStore } from "@/store/player";
import { useFavoritesStore } from "@/store/favorites";
import { CardRow, List } from "@/components/lists";
import { LoadProblem } from "@/components/load-problem";
import { ArtistSkeleton } from "@/components/skeletons";
import { CoverCard, GradientBackground, RowCover, SongMenuButton } from "@/components/ui";
import type { ArtistDetailResponse, ArtistProfile } from "@/types/artist";
import type { Collection } from "@/types/collection";
import type { Track } from "@/types/track";

const HERO_H = 380;
const PREVIEW_COUNT = 5;

function PlayingIcon() {
  const isPlaying = useIsPlaying();
  const accent = useThemeColor("accent");
  return <Ionicons name={isPlaying ? "volume-high" : "pause"} size={16} color={accent} />;
}

function TrackRow({ track, index, onPress }: { track: Track; index: number; onPress: () => void }) {
  const isActive = usePlayerStore((s) => s.currentTrack?.id === track.id);
  const accent = useThemeColor("accent");
  const liked = useFavoritesStore((s) => Boolean(s.tracks[track.id]));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const needsInternet = useNeedsInternet(track.id);

  return (
    <Pressable
      onPress={onPress}
      style={{ opacity: needsInternet ? 0.4 : 1 }}
      className="flex-row items-center py-2 px-5"
    >
      <View className="w-6 items-center mr-2">
        {isActive ? <PlayingIcon /> : <Text className="text-muted text-sm font-medium">{index + 1}</Text>}
      </View>
      <RowCover uri={track.cover_image} size={52} />
      <View className="flex-1 ml-3">
        <Text
          numberOfLines={1}
          className={`text-[15px] font-medium ${isActive ? "text-accent" : "text-foreground"}`}
        >
          {track.title}
        </Text>
        <Text numberOfLines={1} className="text-muted text-xs font-regular mt-0.5">
          {track.album && track.album !== track.title ? `${track.album} · ` : ""}
          {track.duration_formatted}
        </Text>
      </View>
      <TouchableOpacity onPress={() => toggleFavorite(track)} hitSlop={8} className="px-2">
        <Ionicons name={liked ? "heart" : "heart-outline"} size={20} color={liked ? accent : "#8b8e95"} />
      </TouchableOpacity>
      <SongMenuButton track={track} />
    </Pressable>
  );
}

function SectionHeader({ title, count }: { title: string; count?: number }) {
  return (
    <View className="flex-row items-baseline justify-between mb-3 mt-8">
      <Text className="text-foreground text-xl font-medium">{title}</Text>
      {count ? <Text className="text-muted text-xs font-regular">{count}</Text> : null}
    </View>
  );
}

function CollectionRow({ title, items }: { title: string; items: Collection[] }) {
  if (items.length === 0) return null;
  return (
    <View>
      <View className="px-5">
        <SectionHeader title={title} count={items.length} />
      </View>
      <CardRow
        data={items}
        keyExtractor={(c) => c.id}
        cardWidth={140}
        lines={2}
        renderItem={({ item: c }) => (
          <CoverCard
            size={140}
            image={c.image}
            title={c.name}
            subtitle={c.subtitle}
            onPress={() => openCollection(c)}
          />
        )}
      />
    </View>
  );
}

function StatPill({
  icon,
  value,
  label,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  value: string;
  label: string;
}) {
  const accent = useThemeColor("accent");
  return (
    <View className="flex-1 rounded-2xl bg-white/10 px-3 py-3 items-center">
      <Ionicons name={icon} size={16} color={accent} />
      <Text className="text-foreground text-base font-bold mt-1">{value}</Text>
      <Text className="text-muted text-[11px] font-regular">{label}</Text>
    </View>
  );
}

export default function ArtistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // A new artist starts from a clean page
  return <ArtistProfilePage key={id} artistId={id} />;
}

function ArtistProfilePage({ artistId }: { artistId: string }) {
  const accentColor = useThemeColor("accent");
  const mutedColor = useThemeColor("muted");
  const [data, setData] = useState<ArtistDetailResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(artistId));
  const [error, setError] = useState<string | null>(artistId ? null : "Artist not found.");
  const [refreshing, setRefreshing] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  // song list: curated top songs first, then paginated full catalogue
  const [expanded, setExpanded] = useState(false);
  const [extra, setExtra] = useState<Track[]>([]);
  const [page, setPage] = useState(0);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const [bioOpen, setBioOpen] = useState(false);
  const [solidBar, setSolidBar] = useState(false);
  const solidRef = useRef(false);
  // only the newest request counts
  const requestRef = useRef(0);

  const loadArtist = useCallback(
    (fresh = false) => {
      if (!artistId) return;
      const req = ++requestRef.current;
      api
        .getArtist(artistId, fresh)
        .then(
          (res) => {
            if (req !== requestRef.current) return;
            setError(null);
            setData(res);
            setImageFailed(false);
            setExpanded(false);
            setExtra([]);
            setPage(0);
            setCatalogTotal(0);
            setBioOpen(false);
          },
          () => {
            if (req !== requestRef.current) return;
            setError(problemText());
          },
        )
        .finally(() => {
          if (req !== requestRef.current) return;
          setLoading(false);
          setRefreshing(false);
        });
    },
    [artistId],
  );

  useEffect(() => {
    loadArtist();
  }, [loadArtist]);

  useBackOnline(
    useCallback(() => {
      if (error) loadArtist();
    }, [error, loadArtist]),
  );

  const artist: ArtistProfile | null = data?.artist ?? null;
  const top = data?.tracks ?? [];
  // Each song once: the full catalogue repeats the top songs
  const allTracks = [...new Map([...top, ...extra].map((t) => [t.id, t])).values()];
  const shown = expanded ? allTracks : top.slice(0, PREVIEW_COUNT);
  const canLoadMore =
    expanded && (catalogTotal === 0 || allTracks.length < catalogTotal) && extra.length < 200;

  const loadMore = async () => {
    if (!artistId || loadingMore) return;
    setLoadingMore(true);
    try {
      const r = await api.getArtistSongs(artistId, page);
      setExtra((prev) => [...prev, ...r.tracks]);
      setPage((p) => p + 1);
      setCatalogTotal(r.total);
      if (r.tracks.length === 0) setCatalogTotal(allTracks.length);
    } catch {
      // keep the list we have; the button stays so the user can retry
    } finally {
      setLoadingMore(false);
    }
  };

  const handleShowMore = () => {
    if (!expanded) {
      setExpanded(true);
      if (top.length <= PREVIEW_COUNT && extra.length === 0) void loadMore();
      return;
    }
    void loadMore();
  };

  const playAll = () => {
    if (top.length === 0) return;
    startPlayback(top[0], allTracks);
  };

  const shuffle = () => {
    if (top.length === 0) return;
    const shuffled = [...allTracks].sort(() => Math.random() - 0.5);
    void usePlayerStore.getState().playTrack(shuffled[0], shuffled);
    openScreen("/(app)/player");
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const solid = e.nativeEvent.contentOffset.y > HERO_H - 120;
    if (solid !== solidRef.current) {
      solidRef.current = solid;
      setSolidBar(solid);
    }
  };

  const heroUri = artist?.cover_image || artist?.image || null;
  const meta = artist
    ? [
        artist.role ? cap(artist.role) : cap(artist.type),
        artist.languages?.[0] ? cap(artist.languages[0]) : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />

      <View
        className={`absolute top-0 left-0 right-0 z-10 flex-row items-center px-5 pb-2 pt-safe-offset-2 ${solidBar ? "bg-background" : ""}`}
      >
        <TouchableOpacity
          onPress={() => closeScreen()}
          activeOpacity={0.8}
          className="w-10 h-10 rounded-full bg-black/40 items-center justify-center"
        >
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </TouchableOpacity>
        {solidBar && artist ? (
          <Text numberOfLines={1} className="flex-1 text-foreground text-base font-bold mx-3">
            {artist.name}
          </Text>
        ) : (
          <View className="flex-1" />
        )}
        {solidBar && top.length > 0 ? (
          <TouchableOpacity
            onPress={playAll}
            activeOpacity={0.8}
            className="w-10 h-10 rounded-full bg-accent items-center justify-center"
          >
            <Ionicons name="play" size={18} color="#fff" style={{ marginLeft: 2 }} />
          </TouchableOpacity>
        ) : null}
      </View>

      {loading && <ArtistSkeleton heroHeight={HERO_H} />}

      {!loading && error && (
        <View className="flex-1 justify-center pb-16">
          <LoadProblem
            title="Artist unavailable"
            text={error}
            onRetry={() => {
              setLoading(true);
              loadArtist();
            }}
          />
        </View>
      )}

      {!loading && artist && data && (
        <List
          data={shown}
          keyExtractor={(t) => t.id}
          estimatedItemSize={68}
          contentContainerStyle={{ paddingHorizontal: 0 }}
          onScroll={onScroll}
          scrollEventThrottle={32}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadArtist(true);
              }}
              tintColor={accentColor}
              progressViewOffset={60}
            />
          }
          renderItem={({ item, index }) => (
            <TrackRow track={item} index={index} onPress={() => startPlayback(item, allTracks)} />
          )}
          ListEmptyComponent={
            <View className="mx-5 items-center py-10 rounded-3xl bg-field-background">
              <Ionicons name="musical-notes-outline" size={36} color={mutedColor} />
              <Text className="text-muted text-sm font-regular mt-3">No songs for this artist yet.</Text>
            </View>
          }
          ListHeaderComponent={
            <>
              {/* Hero */}
              <View style={{ height: HERO_H }} className="bg-field-background justify-end">
                {heroUri && !imageFailed ? (
                  <Image
                    source={{ uri: heroUri }}
                    style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
                    contentFit="cover"
                    transition={300}
                    onError={() => setImageFailed(true)}
                  />
                ) : (
                  <View className="absolute inset-0 items-center justify-center bg-accent/15">
                    <Ionicons name="person" size={64} color={accentColor} />
                  </View>
                )}
                <GradientBackground colors={["#23262c00", "#23262c55", "#23262cb0"]} />
                <View className="px-6 pb-14">
                  <View className="flex-row items-center gap-2">
                    <Text
                      numberOfLines={2}
                      className="text-white text-5xl font-semibold shrink"
                      style={{ letterSpacing: -1.5, lineHeight: 58 }}
                    >
                      {artist.name}
                    </Text>
                    {artist.verified && <Ionicons name="checkmark-circle" size={22} color="#ebc173" />}
                  </View>
                  <Text className="text-white/80 text-sm font-regular mt-1">
                    {meta}
                    {artist.followers ? `${meta ? " · " : ""}${compact(artist.followers)} followers` : ""}
                  </Text>
                </View>
              </View>

              <View
                className="-mt-9 bg-background px-5 pt-6"
                style={{ borderTopLeftRadius: 36, borderTopRightRadius: 36 }}
              >
                {/* Actions */}
                {top.length > 0 && (
                  <View className="flex-row gap-3">
                    <TouchableOpacity
                      onPress={playAll}
                      activeOpacity={0.85}
                      className="flex-1 h-12 rounded-full bg-accent flex-row items-center justify-center gap-2"
                    >
                      <Ionicons name="play" size={18} color="#fff" />
                      <Text className="text-accent-foreground text-sm font-semibold">Play</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={shuffle}
                      activeOpacity={0.85}
                      className="flex-1 h-12 rounded-full bg-white/10 flex-row items-center justify-center gap-2"
                    >
                      <Ionicons name="shuffle" size={18} color="#fff" />
                      <Text className="text-foreground text-sm font-semibold">Shuffle</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Stats */}
                {artist.followers || artist.fans || artist.languages?.length ? (
                  <View className="flex-row gap-3 mt-4">
                    {artist.followers ? (
                      <StatPill icon="people-outline" value={compact(artist.followers)} label="Followers" />
                    ) : null}
                    {artist.fans ? (
                      <StatPill icon="heart-outline" value={compact(artist.fans)} label="Fans" />
                    ) : null}
                    {artist.languages?.length ? (
                      <StatPill
                        icon="language-outline"
                        value={String(artist.languages.length)}
                        label="Languages"
                      />
                    ) : null}
                  </View>
                ) : null}

                {/* Songs */}
                <SectionHeader title="Popular songs" count={catalogTotal || undefined} />
              </View>
            </>
          }
          ListFooterComponent={
            <>
              <View className="px-5">
                {!expanded || canLoadMore ? (
                  <TouchableOpacity
                    onPress={handleShowMore}
                    disabled={loadingMore}
                    activeOpacity={0.8}
                    className="mt-2 h-11 rounded-full bg-white/10 items-center justify-center flex-row gap-2"
                  >
                    {loadingMore ? (
                      <ActivityIndicator size="small" color={accentColor} />
                    ) : (
                      <Text className="text-foreground text-sm font-semibold">
                        {expanded ? "Load more songs" : "Show more"}
                      </Text>
                    )}
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Horizontal sections */}
              <CollectionRow title="Albums" items={data.albums} />
              <CollectionRow title="Singles & EPs" items={data.singles} />

              {data.similar.length > 0 && (
                <View>
                  <View className="px-5">
                    <SectionHeader title="Fans also like" />
                  </View>
                  <CardRow
                    data={data.similar}
                    keyExtractor={(a) => a.id}
                    cardWidth={110}
                    lines={1}
                    renderItem={({ item: a }) => (
                      <CoverCard
                        size={110}
                        round
                        image={a.image ?? ""}
                        title={a.name}
                        onPress={() => openScreen({ pathname: "/(app)/artist/[id]", params: { id: a.id } })}
                      />
                    )}
                  />
                </View>
              )}

              {/* About */}
              {artist.bio || artist.born || artist.wiki || artist.languages?.length ? (
                <View className="px-5">
                  <SectionHeader title="About" />
                  {artist.bio ? (
                    <Pressable onPress={() => setBioOpen((v) => !v)}>
                      <Text
                        numberOfLines={bioOpen ? undefined : 4}
                        className="text-muted text-sm font-regular leading-6"
                      >
                        {artist.bio}
                      </Text>
                      <Text className="text-accent text-sm font-semibold mt-2">
                        {bioOpen ? "Show less" : "Read more"}
                      </Text>
                    </Pressable>
                  ) : null}

                  {artist.born ? (
                    <View className="flex-row items-center gap-2 mt-4">
                      <Ionicons name="calendar-outline" size={16} color={mutedColor} />
                      <Text className="text-muted text-sm font-regular">Born {artist.born}</Text>
                    </View>
                  ) : null}

                  {artist.languages?.length ? (
                    <View className="flex-row flex-wrap gap-2 mt-4">
                      {artist.languages.map((l) => (
                        <View key={l} className="rounded-full bg-white/10 px-3 py-1.5">
                          <Text className="text-foreground text-xs font-medium">{cap(l)}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {artist.wiki ? (
                    <TouchableOpacity
                      onPress={() => void Linking.openURL(artist.wiki as string)}
                      activeOpacity={0.8}
                      className="self-start flex-row items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 mt-4"
                    >
                      <Ionicons name="globe-outline" size={16} color="#fff" />
                      <Text className="text-foreground text-xs font-semibold">Wikipedia</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </>
          }
        />
      )}
    </View>
  );
}
