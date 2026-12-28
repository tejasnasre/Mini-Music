import { Stack } from "expo-router";
import "../global.css";
import "@/lib/fonts";
import { Observe, ObserveRoot } from "expo-observe";
import { HeroUINativeProvider } from "heroui-native/provider";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaListener } from "react-native-safe-area-context";
import { Uniwind } from "uniwind";
import { useEffect, useRef } from "react";
import TrackPlayer, { Event, PlayerCommand } from "@rntp/player";
import { CrashScreen } from "@/components/crash-screen";
import { toast, ToastBridge } from "@/lib/toast";
import { usePlayerStore } from "@/store/player";

Uniwind.setTheme("dark");

// Has to run before any screen opens. Each call replaces the whole configuration, so keep it to this one.
Observe.configure({ integrations: { "expo-router": true } });

/** Bottom sheet as tall as its content. Kept in this stack so it opens above the tab bar. */
const sheet = {
  presentation: "formSheet",
  sheetAllowedDetents: "fitToContents",
  sheetCornerRadius: 28,
  contentStyle: { backgroundColor: "#2d3037" },
} as const;

export default function RootLayout() {
  const playerSetupDoneRef = useRef(false);

  useEffect(() => {
    const sub = TrackPlayer.addEventListener(Event.MediaItemTransition, ({ item }) => {
      if (item?.mediaId) usePlayerStore.getState().onTrackChange(item.mediaId);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (playerSetupDoneRef.current) return;

    // Mark early so Fast Refresh remounts don't double-init
    playerSetupDoneRef.current = true;
    usePlayerStore.getState().dropStaleQueue();

    const playbackErrorSub = TrackPlayer.addEventListener(
      Event.PlaybackError,
      (event) => {
        console.error("[RNTP] PlaybackError:", event.code, event.message);
        toast({
          variant: "danger",
          label: "Couldn't play this song",
          description:
            event.code === "network"
              ? "Check your internet connection, then press play to try again."
              : "Its audio file can't be opened. Try another song.",
        });
      },
    );

    // setupPlayer is async — must be awaited before calling setCommands.
    // Without await, setCommands (and any subsequent play calls) race against
    // an uninitialised player, which silently breaks HLS playback.
    const setup = async () => {
      try {
        await TrackPlayer.setupPlayer({
          contentType: "music",
          // Played songs stay on the phone, oldest removed first. Its `preloading` option stays off:
          // on Android it fills the memory buffer with the next song, and seeking then fails.
          cache: { maxSizeBytes: 500 * 1024 * 1024 },
          // Keeps Wi-Fi and the processor awake while streaming with the screen off
          // Swiping the app away from recents stops the music and removes the notification
          android: { wakeMode: "network", taskRemovedBehavior: "stop" },
        });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        // Expected on Fast Refresh / remount when already initialized.
        if (!message.toLowerCase().includes("already set up")) {
          console.error("[RNTP] setupPlayer failed:", message);
          return; // Don't call setCommands if setup genuinely failed
        }
      }

      try {
        TrackPlayer.setCommands({
          capabilities: [
            PlayerCommand.PlayPause,
            PlayerCommand.Next,
            PlayerCommand.Previous,
            PlayerCommand.Seek,
            PlayerCommand.Stop,
          ],
        });
        usePlayerStore.getState().restoreModes();
      } catch (err: unknown) {
        console.error(
          "[RNTP] setCommands failed:",
          err instanceof Error ? err.message : String(err),
        );
      }
    };

    void setup();

    return () => {
      playbackErrorSub.remove();
    };
  }, []);

  return (
    <ObserveRoot errorBoundaryFallback={({ resetError }) => <CrashScreen onRetry={resetError} />}>
      <GestureHandlerRootView className="flex-1">
        <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
          <HeroUINativeProvider
            config={{ devInfo: { stylingPrinciples: false } }}
          >
            <ToastBridge />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="song-menu" options={sheet} />
              <Stack.Screen name="download" options={sheet} />
              <Stack.Screen name="confirm" options={sheet} />
            </Stack>
          </HeroUINativeProvider>
        </SafeAreaListener>
      </GestureHandlerRootView>
    </ObserveRoot>
  );
}
