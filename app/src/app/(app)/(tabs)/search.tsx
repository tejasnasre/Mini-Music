import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { api } from "@/lib/api";
import { startPlayback, openCollection as showCollection } from "@/lib/nav";
import { openScreen } from "@/lib/screens";
import { problemText, useBackOnline, useOffline } from "@/lib/network";
import { List } from "@/components/lists";
import { LoadProblem } from "@/components/load-problem";
import { GridSkeleton, RowsSkeleton } from "@/components/skeletons";
import { CoverCard, Header, RowCover, SongMenuButton, TrackItem } from "@/components/ui";
import { useRecentsStore } from "@/store/recents";
import type { Track } from "@/types/track";
import type { Collection } from "@/types/collection";
import type { ArtistProfile } from "@/types/artist";

const TABS = ["Songs", "Albums", "Artists", "Playlists"] as const;
type Tab = (typeof TABS)[number];

interface Results {
  /** What was searched for. Rows use this, so typing on doesn't redraw them. */
  term: string;
  songs: Track[];
  albums: Collection[];
  artists: ArtistProfile[];
  playlists: Collection[];
}

const NOTHING: Results = { term: "", songs: [], albums: [], artists: [], playlists: [] };

const keyboard = { keyboardShouldPersistTaps: "handled", keyboardDismissMode: "on-drag" } as const;

const SUGGESTIONS = [
  "Arijit Singh",
  "Lofi",
  "Punjabi hits",
  "Romantic",
  "Workout",
  "90s Bollywood",
  "Taylor Swift",
  "Sufi",
];

export default function SearchScreen() {
  const accent = useThemeColor("accent");
  const muted = useThemeColor("muted");
  const { width } = useWindowDimensions();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("Songs");
  const [retry, setRetry] = useState(0);
  const [results, setResults] = useState(NOTHING);
  /** The search that went wrong, if the last one did. */
  const [failedSearch, setFailedSearch] = useState<string | null>(null);

  const recents = useRecentsStore((s) => s.queries);
  const addRecent = useRecentsStore((s) => s.add);
  const removeRecent = useRecentsStore((s) => s.remove);
  const clearRecents = useRecentsStore((s) => s.clear);

  const query = q.trim();
  const offline = useOffline();
  const cardW = Math.floor((width - 48 - 16) / 2);

  const search = `${retry} ${query}`;
  const { songs, albums, artists, playlists, term } = query ? results : NOTHING;
  const failed = Boolean(query) && failedSearch === search;
  const loading = Boolean(query) && term !== query && !failed;

  useEffect(() => {
    if (!query) return;
    const abort = new AbortController();
    const { signal } = abort;
    const t = setTimeout(async () => {
      try {
        const [songs, albums, { artists }, playlists] = await Promise.all([
          api.searchSongs(query, 25, signal),
          api.searchCollections("album", query, 20, signal),
          api.getArtists(query, signal),
          api.searchCollections("playlist", query, 20, signal),
        ]);
        if (signal.aborted) return;
        setResults({ term: query, songs, albums, artists, playlists });
        setFailedSearch(null);
        // jump to the first tab that actually has results
        const counts: [Tab, number][] = [
          ["Songs", songs.length],
          ["Albums", albums.length],
          ["Artists", artists.length],
          ["Playlists", playlists.length],
        ];
        setTab((cur) =>
          counts.find(([n]) => n === cur)?.[1] ? cur : (counts.find(([, c]) => c > 0)?.[0] ?? cur),
        );
      } catch {
        if (!signal.aborted) setFailedSearch(search);
      }
    }, 400);
    return () => {
      clearTimeout(t);
      abort.abort();
    };
  }, [query, search]);

  useBackOnline(
    useCallback(() => {
      if (failed) setRetry((n) => n + 1);
    }, [failed]),
  );

  const counts: Record<Tab, number> = {
    Songs: songs.length,
    Albums: albums.length,
    Artists: artists.length,
    Playlists: playlists.length,
  };

  const openCollection = (c: Collection) => {
    addRecent(term);
    showCollection(c);
  };

  const pick = (text: string) => {
    setQ(text);
    addRecent(text);
    inputRef.current?.blur();
  };

  const hasAny = Object.values(counts).some((n) => n > 0);

  const message = (
    icon: React.ComponentProps<typeof Ionicons>["name"],
    title: string,
    sub?: string,
  ) => (
    <View className="items-center pt-16 px-8">
      <View className="w-20 h-20 rounded-full bg-white/10 items-center justify-center mb-4">
        <Ionicons name={icon} size={34} color={muted} />
      </View>
      <Text className="text-foreground text-lg font-bold text-center">{title}</Text>
      {sub ? <Text className="text-muted text-sm font-regular text-center mt-1.5">{sub}</Text> : null}
    </View>
  );

  const notice = (
    <>
      {loading &&
        counts[tab] === 0 &&
        (tab === "Songs" ? (
          <RowsSkeleton />
        ) : tab === "Artists" ? (
          <RowsSkeleton cover={64} round />
        ) : (
          <GridSkeleton cardWidth={cardW} />
        ))}

      {query && failed && !loading && (
        <LoadProblem title="Couldn't search" text={problemText(offline)} onRetry={() => setRetry((n) => n + 1)} />
      )}

      {query &&
        !failed &&
        !loading &&
        !hasAny &&
        message(
          "search-outline",
          `No results for “${query}”`,
          "Check the spelling or try a different keyword.",
        )}

      {query &&
        !failed &&
        hasAny &&
        counts[tab] === 0 &&
        !loading &&
        message("albums-outline", `No ${tab.toLowerCase()} found`, `Try another tab for “${query}”.`)}
    </>
  );

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <Header tab title="Search" />

      <View className="mx-6 mb-3 h-12 flex-row items-center rounded-full bg-white/10 px-4">
        <Ionicons name="search" size={18} color={muted} />
        <TextInput
          ref={inputRef}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => addRecent(query)}
          placeholder="Songs, albums, artists, playlists"
          placeholderTextColor={muted}
          className="flex-1 h-12 px-3 text-foreground text-[15px]"
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {loading ? (
          <ActivityIndicator size="small" color={accent} />
        ) : q.length > 0 ? (
          <TouchableOpacity onPress={() => setQ("")} hitSlop={10}>
            <Ionicons name="close-circle" size={20} color={muted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {query ? (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, gap: 6 }}
            className="mb-3 grow-0"
          >
            {TABS.map((t) => {
              const on = tab === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setTab(t)}
                  className={`flex-row items-center gap-1.5 px-3.5 h-9 rounded-full ${on ? "bg-accent" : "bg-white/10"}`}
                >
                  <Text
                    className={`text-[13px] font-semibold ${on ? "text-accent-foreground" : "text-foreground"}`}
                  >
                    {t}
                  </Text>
                  {counts[t] > 0 && (
                    <Text
                      className={`text-[11px] font-medium ${on ? "text-accent-foreground/80" : "text-muted"}`}
                    >
                      {counts[t]}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {!query ? (
        <ScrollView {...keyboard} contentContainerClassName="px-6 pb-56">
          <View>
            {recents.length > 0 && (
              <View className="mb-6">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-foreground text-lg font-medium">Recent</Text>
                  <TouchableOpacity onPress={clearRecents} hitSlop={8}>
                    <Text className="text-accent text-xs font-semibold">Clear all</Text>
                  </TouchableOpacity>
                </View>
                {recents.map((r) => (
                  <Pressable key={r} onPress={() => pick(r)} className="flex-row items-center py-3">
                    <Ionicons name="time-outline" size={18} color={muted} />
                    <Text numberOfLines={1} className="flex-1 text-foreground text-[15px] font-regular ml-3">
                      {r}
                    </Text>
                    <TouchableOpacity onPress={() => removeRecent(r)} hitSlop={10}>
                      <Ionicons name="close" size={18} color={muted} />
                    </TouchableOpacity>
                  </Pressable>
                ))}
              </View>
            )}
            <Text className="text-foreground text-lg font-medium mb-3">Try searching</Text>
            <View className="flex-row flex-wrap gap-2.5">
              {SUGGESTIONS.map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => pick(s)}
                  activeOpacity={0.8}
                  className="flex-row items-center gap-1.5 rounded-full bg-white/10 px-4 h-10"
                >
                  <Ionicons name="trending-up" size={14} color={accent} />
                  <Text className="text-foreground text-[13px] font-medium">{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      ) : tab === "Songs" ? (
        <List
          key={tab}
          {...keyboard}
          data={songs}
          keyExtractor={(t) => t.id}
          estimatedItemSize={78}
          ListHeaderComponent={notice}
          renderItem={({ item: t }) => (
            <TrackItem
              track={t}
              onPress={() => {
                addRecent(term);
                startPlayback(t, songs);
              }}
              right={<SongMenuButton track={t} />}
            />
          )}
        />
      ) : tab === "Artists" ? (
        <List
          key={tab}
          {...keyboard}
          data={artists}
          keyExtractor={(a) => a.id}
          estimatedItemSize={84}
          ListHeaderComponent={notice}
          renderItem={({ item: a }) => (
            <Pressable
              onPress={() => {
                addRecent(term);
                openScreen({ pathname: "/(app)/artist/[id]", params: { id: a.id } });
              }}
              className="flex-row items-center py-2.5"
            >
              <RowCover uri={a.image ?? ""} size={64} radius={32} />
              <View className="flex-1 ml-4">
                <View className="flex-row items-center gap-1.5">
                  <Text numberOfLines={1} className="shrink text-foreground text-base font-semibold">
                    {a.name}
                  </Text>
                  {a.verified && <Ionicons name="checkmark-circle" size={15} color="#ebc173" />}
                </View>
                <Text className="text-muted text-xs font-regular mt-0.5">
                  {a.role ? a.role.charAt(0).toUpperCase() + a.role.slice(1) : "Artist"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={muted} />
            </Pressable>
          )}
        />
      ) : (
        <List
          key={tab}
          {...keyboard}
          data={tab === "Albums" ? albums : playlists}
          keyExtractor={(c) => c.id}
          numColumns={2}
          estimatedItemSize={cardW + 58}
          ListHeaderComponent={notice}
          // Legend List's own column gap pushes the grid past the page margin
          renderItem={({ item: c, index }) => (
            <View style={{ alignItems: index % 2 ? "flex-end" : "flex-start", paddingBottom: 16 }}>
              <CoverCard
                size={cardW}
                image={c.image}
                title={c.name}
                subtitle={c.subtitle}
                onPress={() => openCollection(c)}
              />
            </View>
          )}
        />
      )}
    </View>
  );
}
