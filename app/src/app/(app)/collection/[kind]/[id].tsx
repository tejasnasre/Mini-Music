import { View, Text, Pressable } from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { api } from "@/lib/api";
import { compact, countSongs } from "@/lib/format";
import { openArtist, startPlayback } from "@/lib/nav";
import { problemText, useBackOnline } from "@/lib/network";
import { List } from "@/components/lists";
import { ListActions } from "@/components/list-actions";
import { LoadProblem } from "@/components/load-problem";
import { CollectionSkeleton } from "@/components/skeletons";
import { Header, SongMenuButton, TrackItem } from "@/components/ui";
import type { CollectionDetail } from "@/types/collection";

export default function CollectionScreen() {
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  const [data, setData] = useState<CollectionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    api.getCollection(kind === "album" ? "album" : "playlist", id).then(
      (detail) => {
        setData(detail);
        setError(null);
      },
      () => setError(problemText()),
    );
  }, [kind, id]);

  useEffect(load, [load]);
  useBackOnline(
    useCallback(() => {
      if (error) load();
    }, [error, load]),
  );

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="auto" />
      <Header title={data?.name ?? (kind === "album" ? "Album" : "Playlist")} />
      {!data && !error && <CollectionSkeleton />}
      {error && (
        <LoadProblem
          title={`Couldn't load this ${kind === "album" ? "album" : "playlist"}`}
          text={error}
          onRetry={() => {
            setError(null);
            load();
          }}
        />
      )}
      {data && (
        <List
          data={data.tracks}
          keyExtractor={(t) => t.id}
          estimatedItemSize={78}
          ListHeaderComponent={
            <View className="items-center mb-5">
              <Image
                source={{ uri: data.image }}
                style={{ width: 200, height: 200, borderRadius: 18 }}
                contentFit="cover"
              />
              {data.artists.length > 0 && (
                <View className="flex-row flex-wrap justify-center mt-3">
                  {data.artists.map((a, i) => (
                    <Pressable key={a.id} onPress={() => openArtist(a)} accessibilityRole="link">
                      <Text className="text-foreground text-sm font-semibold">
                        {a.name}
                        {i < data.artists.length - 1 ? ", " : ""}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <Text className="text-muted text-xs font-regular mt-2">
                {[data.year, countSongs(data.tracks.length)].filter(Boolean).join(" · ")}
              </Text>
              {data.description ? (
                <Text className="text-muted text-sm font-regular text-center leading-5 mt-2">
                  {data.description}
                </Text>
              ) : null}
              <View className="mt-4">
                <ListActions tracks={data.tracks} />
              </View>
            </View>
          }
          renderItem={({ item: t }) => (
            <TrackItem
              track={t}
              detail={t.stats.popularity ? `${compact(t.stats.popularity)} plays` : undefined}
              onPress={() => startPlayback(t, data.tracks)}
              right={<SongMenuButton track={t} />}
            />
          )}
        />
      )}
    </View>
  );
}
