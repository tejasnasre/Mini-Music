import {
  View,
  Text,
  ScrollView,
  Pressable,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect } from "expo-router";
import { ObserveInteractiveMarker } from "expo-observe";
import { useCallback, useEffect, useRef, useState } from "react";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { Spinner } from "heroui-native/spinner";
import { useThemeColor } from "heroui-native/hooks";

import { useHistoryStore } from "@/store/history";
import { useHomeStore } from "@/store/home";
import { usePlayerStore } from "@/store/player";
import { LANGUAGES, useSettingsStore } from "@/store/settings";
import { openCollection, startPlayback } from "@/lib/nav";
import { problemText, useBackOnline, useNeedsInternet } from "@/lib/network";
import { CardRow } from "@/components/lists";
import { PlayDownloads } from "@/components/load-problem";
import { HomeSkeleton } from "@/components/skeletons";
import {
  CoverCard,
  FADE_IN,
  GradientBackground,
  Glass,
  IconButton,
  RowCover,
  SongMenuButton,
} from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { cap } from "@/lib/format";
import { toast } from "@/lib/toast";
import { WHATS_NEW } from "@/lib/whats-new";
import { openScreen } from "@/lib/screens";
import type { FeedArtist, FeedItem } from "@/types/feed";
import type { Track } from "@/types/track";

function SectionTitle({ title, onAll }: { title: string; onAll?: () => void }) {
  return (
    <View className="flex-row items-center justify-between px-5 mb-3.5">
      <Text className="text-foreground text-2xl font-medium" style={{ letterSpacing: -0.5 }}>
        {title}
      </Text>
      {onAll && (
        <TouchableOpacity onPress={onAll} activeOpacity={0.8}>
          <Glass
            className="bg-white/10"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingLeft: 14,
              paddingRight: 8,
              height: 36,
              borderRadius: 18,
              overflow: "hidden",
            }}
          >
            <Text className="text-white/80 text-sm font-regular">All songs</Text>
            <Ionicons name="chevron-forward" size={16} color="#fff" />
          </Glass>
        </TouchableOpacity>
      )}
    </View>
  );
}

function ArtistTile({ artist }: { artist: FeedArtist }) {
  return (
    <Pressable
      onPress={() => openScreen({ pathname: "/(app)/artist/[id]", params: { id: artist.id } })}
      style={{ width: 84 }}
    >
      <Image
        source={{ uri: artist.image ?? undefined }}
        recyclingKey={artist.id}
        cachePolicy="memory-disk"
        style={{ width: 84, height: 84, borderRadius: 18, backgroundColor: "#2d3037" }}
        contentFit="cover"
        transition={FADE_IN}
      />
      <Text numberOfLines={1} className="text-foreground text-[13px] font-medium text-center mt-2">
        {artist.name}
      </Text>
    </Pressable>
  );
}

/** What a card shows for a feed item, whichever kind it is. */
function cardFor(item: FeedItem) {
  return item.kind === "song"
    ? {
        id: item.track.id,
        image: item.track.cover_image,
        title: item.track.title,
        subtitle: item.track.artists[0]?.name || "Song",
      }
    : {
        id: item.id,
        image: item.image,
        title: item.name,
        subtitle: item.subtitle || cap(item.kind),
      };
}

/** Plays a song together with the other songs of its section, or opens an album or playlist. */
function openItem(item: FeedItem, section: FeedItem[]) {
  if (item.kind !== "song") openCollection(item);
  else
    startPlayback(
      item.track,
      section.flatMap((i) => (i.kind === "song" ? [i.track] : [])),
    );
}

function TrendingCard({ item, width, onPress }: { item: FeedItem; width: number; onPress: () => void }) {
  const card = cardFor(item);
  return (
    <Pressable
      onPress={onPress}
      style={{
        width,
        height: width * 0.68,
        borderRadius: 18,
        overflow: "hidden",
        backgroundColor: "#2d3037",
      }}
    >
      <Image
        source={{ uri: card.image }}
        recyclingKey={card.id}
        cachePolicy="memory-disk"
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        contentFit="cover"
        transition={FADE_IN}
      />
      <GradientBackground colors={["#00000000", "#00000000", "#000000aa"]} />
      <View className="absolute left-4 bottom-4 right-20">
        <Text numberOfLines={1} className="text-white text-lg font-medium">
          {card.title}
        </Text>
        <Text numberOfLines={1} className="text-white/60 text-sm font-regular mt-0.5">
          {card.subtitle}
        </Text>
      </View>
      <View className="absolute right-3.5 bottom-3.5">
        <Glass
          className="bg-white/25"
          style={{
            width: 46,
            height: 46,
            borderRadius: 23,
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <Ionicons
            name={item.kind === "song" ? "play" : "chevron-forward"}
            size={22}
            color="#fff"
            style={{ marginLeft: 2 }}
          />
        </Glass>
      </View>
    </Pressable>
  );
}

function SongRow({ track, onPress }: { track: Track; onPress: () => void }) {
  const isActive = usePlayerStore((s) => s.currentTrack?.id === track.id);
  const needsInternet = useNeedsInternet(track.id);
  return (
    <Pressable
      onPress={onPress}
      style={{ opacity: needsInternet ? 0.4 : 1 }}
      className="flex-row items-center py-2 px-5"
    >
      <RowCover uri={track.cover_image} size={58} />
      <View className="flex-1 ml-4">
        <Text
          numberOfLines={1}
          className={`text-base font-medium ${isActive ? "text-accent" : "text-foreground"}`}
        >
          {track.title}
        </Text>
        <Text numberOfLines={1} className="text-muted text-sm font-regular mt-0.5">
          {track.artists.map((a) => a.name).join(", ") || "Unknown"}
        </Text>
      </View>
      <SongMenuButton track={track} color="#fff" />
    </Pressable>
  );
}

function LanguageChips() {
  const languages = useSettingsStore((s) => s.languages);
  const toggle = useSettingsStore((s) => s.toggleLanguage);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      className="mb-7 grow-0"
    >
      {LANGUAGES.map((l) => {
        const on = languages.includes(l);
        return (
          <Pressable
            key={l}
            onPress={() => toggle(l)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            className={`h-9 px-4 rounded-full items-center justify-center ${on ? "bg-accent" : "bg-white/10"}`}
          >
            <Text
              className={`text-[13px] font-semibold ${on ? "text-accent-foreground" : "text-foreground"}`}
            >
              {cap(l)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mb-7">
      <SectionTitle title={title} />
      {children}
    </View>
  );
}

/** How long a feed is good for before coming back to Home loads a new one. */
const FEED_MS = 30 * 60_000;

function errorText(err: unknown): string {
  // Older builds of the API don't have the home feed.
  if (__DEV__ && err instanceof ApiError && err.status === 404) {
    return "The music server is out of date. Rebuild it with “bun run docker:up” in the api folder.";
  }
  if (err instanceof ApiError) return "The music server had a problem. Try again in a moment.";
  return problemText();
}

export default function Home() {
  const history = useHistoryStore((s) => s.tracks);
  const feed = useHomeStore((s) => s.feed);
  const languages = useSettingsStore((s) => s.languages);
  const tipSeen = useSettingsStore((s) => s.tipSeen);
  const unread = useSettingsStore((s) => s.whatsNewSeen !== WHATS_NEW.id);
  const accentColor = useThemeColor("accent");
  const { width } = useWindowDimensions();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  /** Languages the last finished load was for; null until one finishes, even if it failed. */
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  // ignore responses for languages that are no longer picked
  const requestRef = useRef(0);
  const loadedRef = useRef({ languages: "", at: 0 });

  const loadFeed = useCallback(
    async (fresh = false) => {
      const req = ++requestRef.current;
      loadedRef.current = { languages: languages.join(), at: Date.now() };
      setLoading(true);
      try {
        const next = await api.getHome(languages, fresh);
        if (req !== requestRef.current) return;
        useHomeStore.setState({ feed: next });
        setError(null);
      } catch (err: unknown) {
        if (req !== requestRef.current) return;
        setError(errorText(err));
        loadedRef.current.at = 0;
      }
      setLoadedFor(languages.join());
      setLoading(false);
      setRefreshing(false);
    },
    [languages],
  );

  // The tab stays open, so this also runs on coming back to it
  useFocusEffect(
    useCallback(() => {
      const last = loadedRef.current;
      if (last.languages !== languages.join() || Date.now() - last.at > FEED_MS) void loadFeed();
    }, [languages, loadFeed]),
  );

  useBackOnline(
    useCallback(() => {
      if (error) void loadFeed();
    }, [error, loadFeed]),
  );

  useEffect(() => {
    if (tipSeen) return;
    // Shown once, and it goes away by itself
    const timer = setTimeout(() => {
      useSettingsStore.setState({ tipSeen: true });
      toast({
        label: "Make it yours",
        description: "Create your own playlists and add songs to your favorites.",
        duration: 5000,
        actionLabel: "OK",
        onActionPress: ({ hide }) => hide(),
      });
    }, 5000);
    return () => clearTimeout(timer);
  }, [tipSeen]);

  const cardW = Math.min(width * 0.8, 340);
  const topChart = feed?.topChart;
  // On opening the app and on a language change. Later reloads keep the feed on screen,
  // and a failed one falls back to the saved feed.
  const showSkeleton = loading && !refreshing && (!feed || loadedFor !== languages.join());
  const hidesSavedFeed = showSkeleton && Boolean(feed);
  useEffect(() => {
    if (!hidesSavedFeed) return;
    // Requests have no time limit, so a server that hangs must not hide the saved feed for good
    const timer = setTimeout(() => setLoadedFor(languages.join()), 5000);
    return () => clearTimeout(timer);
  }, [hidesSavedFeed, languages]);

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      {/* Ready once the feed, or the message that it couldn't load, takes the skeleton's place */}
      {!showSkeleton && <ObserveInteractiveMarker />}

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadFeed(true);
            }}
            tintColor={accentColor}
          />
        }
      >
        <View className="flex-row items-center justify-between px-5 pt-safe-offset-3 pb-5">
          <View>
            <Text className="text-muted text-sm font-regular">
              {new Date().getHours() < 12
                ? "Good morning"
                : new Date().getHours() < 18
                  ? "Good afternoon"
                  : "Good evening"}
            </Text>
            <Text className="text-foreground text-3xl font-semibold" style={{ letterSpacing: -0.8 }}>
              Discover
            </Text>
          </View>
          <View className="flex-row items-center gap-2.5">
            {feed && loading && !refreshing && !showSkeleton && <Spinner size="sm" color="default" />}
            <IconButton
              icon="notifications-outline"
              label={unread ? "What's new, unread" : "What's new"}
              size={20}
              onPress={() => openScreen("/(app)/whats-new")}
              className="w-11 h-11 rounded-full bg-white/10 items-center justify-center"
            >
              {unread && <View className="absolute top-2.5 right-3 w-2 h-2 rounded-full bg-accent" />}
            </IconButton>
            <IconButton
              icon="settings-outline"
              label="Settings"
              size={20}
              onPress={() => openScreen("/(app)/settings")}
              className="w-11 h-11 rounded-full bg-white/10 items-center justify-center"
            />
          </View>
        </View>

        <LanguageChips />

        {error && (
          <View className="mx-5 mb-7 rounded-2xl bg-field-background p-4">
            <View className="flex-row items-center">
              <Ionicons name="cloud-offline-outline" size={24} color={accentColor} />
              <Text className="flex-1 text-foreground text-sm font-regular leading-5 mx-3">{error}</Text>
              <TouchableOpacity
                onPress={() => void loadFeed()}
                disabled={loading}
                accessibilityRole="button"
                className="bg-accent rounded-full px-4 py-2"
                style={{ opacity: loading ? 0.5 : 1 }}
              >
                <Text className="text-accent-foreground text-sm font-semibold">Retry</Text>
              </TouchableOpacity>
            </View>
            <PlayDownloads className="mt-4" />
          </View>
        )}

        {history.length > 0 && (
          <Section title="Listen again">
            <CardRow
              data={history}
              keyExtractor={(t) => t.id}
              cardWidth={112}
              lines={2}
              renderItem={({ item: t }) => (
                <CoverCard
                  size={112}
                  trackId={t.id}
                  image={t.cover_image}
                  title={t.title}
                  subtitle={t.artists[0]?.name}
                  onPress={() => startPlayback(t, history)}
                />
              )}
            />
          </Section>
        )}

        {showSkeleton && <HomeSkeleton cardWidth={cardW} />}

        {feed && !showSkeleton && (
          <>
            {feed.artists.length > 0 && (
              <Section title="Top artists right now">
                <CardRow
                  data={feed.artists}
                  keyExtractor={(a) => a.id}
                  cardWidth={84}
                  lines={1}
                  renderItem={({ item }) => <ArtistTile artist={item} />}
                />
              </Section>
            )}

            <Section title="Trending now">
              <CardRow
                data={feed.trending}
                keyExtractor={(item) => cardFor(item).id}
                cardWidth={cardW}
                cardHeight={cardW * 0.68}
                gap={12}
                snapToInterval={cardW + 12}
                decelerationRate="fast"
                renderItem={({ item }) => (
                  <TrendingCard item={item} width={cardW} onPress={() => openItem(item, feed.trending)} />
                )}
              />
            </Section>

            {feed.topSongs.length > 0 && (
              <View className="mb-5">
                <SectionTitle
                  title="Top songs"
                  onAll={topChart ? () => openCollection(topChart) : undefined}
                />
                {feed.topSongs.map((t) => (
                  <SongRow key={t.id} track={t} onPress={() => startPlayback(t, feed.topSongs)} />
                ))}
              </View>
            )}

            {feed.charts.length > 0 && (
              <Section title="Top charts">
                <CardRow
                  data={feed.charts.slice(0, 10)}
                  keyExtractor={(c) => c.id}
                  cardWidth={150}
                  lines={2}
                  renderItem={({ item: c, index }) => (
                    <CoverCard
                      size={150}
                      badge={String(index + 1)}
                      image={c.image}
                      title={c.name}
                      subtitle={cap(c.language ?? "")}
                      onPress={() => openCollection(c)}
                    />
                  )}
                />
              </Section>
            )}

            {feed.newReleases.length > 0 && (
              <Section title="New releases">
                <CardRow
                  data={feed.newReleases}
                  keyExtractor={(item) => cardFor(item).id}
                  cardWidth={150}
                  lines={2}
                  renderItem={({ item }) => {
                    const { id, ...card } = cardFor(item);
                    return (
                      <CoverCard {...card} trackId={item.kind === "song" ? id : undefined} size={150} onPress={() => openItem(item, feed.newReleases)} />
                    );
                  }}
                />
              </Section>
            )}

            {feed.playlists.length > 0 && (
              <Section title="Featured playlists">
                <CardRow
                  data={feed.playlists}
                  keyExtractor={(c) => c.id}
                  cardWidth={150}
                  lines={2}
                  renderItem={({ item: c }) => (
                    <CoverCard
                      size={150}
                      image={c.image}
                      title={c.name}
                      subtitle={c.subtitle}
                      onPress={() => openCollection(c)}
                    />
                  )}
                />
              </Section>
            )}
          </>
        )}

        <View className="h-52" />
      </ScrollView>
    </View>
  );
}
