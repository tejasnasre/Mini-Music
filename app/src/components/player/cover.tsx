import { useCallback, useEffect, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { smallCover } from "@/lib/format";
import { closeScreen } from "@/lib/screens";
import { useCanSkip, usePlayerStore } from "@/store/player";

/** How far the cover has to be pulled, or how fast (per second), to count as a swipe. */
const FAR = 80;
const FAST = 800;

const LEAVE = { duration: 160, easing: Easing.in(Easing.quad) };
const ARRIVE = { duration: 260, easing: Easing.out(Easing.cubic) };

/** Cover art: swipe left for the next song, right for the previous one, down to close the player. */
export function SwipeableCover({ id, uri }: { id: string; uri: string }) {
  const { skipToNext, skipToPrevious } = usePlayerStore.getState();
  const canSkip = useCanSkip();
  const { width } = useWindowDimensions();
  const [size, setSize] = useState(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  /** Side the old cover left on while the next song is on its way: -1 left, 1 right, 0 none. */
  const side = useSharedValue(0);
  const swipes = useSharedValue(0);

  const arrive = useCallback(() => {
    const from = -side.get() * width;
    if (from === 0) return;
    side.set(0);
    x.set(withSequence(withTiming(from, { duration: 0 }), withTiming(0, ARRIVE)));
  }, [side, width, x]);

  useEffect(arrive, [id, arrive]);

  /** Runs once the old cover is off the screen. */
  const skip = (direction: number, swipe: number) => {
    void (direction < 0 ? skipToNext() : skipToPrevious());
    // Bring a cover back even if the song didn't change
    setTimeout(() => {
      if (swipes.get() === swipe) arrive();
    }, 800);
  };
  const close = () => closeScreen();

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .activeOffsetY([-10_000, 12])
    .onUpdate((e) => {
      if (side.get() !== 0) return;
      const sideways = Math.abs(e.translationX) > Math.abs(e.translationY);
      const open = e.translationX < 0 ? canSkip.next : canSkip.previous;
      // With no song on that side, the cover only gives a little
      x.set(sideways ? e.translationX * (open ? 1 : 0.2) : 0);
      y.set(sideways ? 0 : Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (side.get() !== 0) return;
      // The player slides down from where the cover was let go
      if (y.get() > FAR) return scheduleOnRN(close);
      y.set(withTiming(0, ARRIVE));

      const direction = Math.sign(x.get());
      const open = direction < 0 ? canSkip.next : canSkip.previous;
      const enough = Math.abs(x.get()) > FAR || e.velocityX * direction > FAST;
      if (!direction || !open || !enough) {
        x.set(withTiming(0, ARRIVE));
        return;
      }
      const swipe = swipes.get() + 1;
      swipes.set(swipe);
      side.set(direction);
      x.set(withTiming(direction * width, LEAVE, () => scheduleOnRN(skip, direction, swipe)));
    });

  const moved = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));

  return (
    <View
      className="flex-1 items-center justify-center"
      onLayout={({ nativeEvent: { layout } }) => setSize(Math.min(layout.width, layout.height))}
    >
      <GestureDetector gesture={pan}>
        <Animated.View
          style={[{ width: size, height: size, borderRadius: 24, overflow: "hidden" }, moved]}
        >
          <Image
            source={{ uri }}
            // Clears the old picture at once, so it never slides in with the new song
            recyclingKey={id}
            // Already loaded by the lists, so there is a picture right away
            placeholder={{ uri: smallCover(uri) }}
            placeholderContentFit="cover"
            style={{ width: "100%", height: "100%", backgroundColor: "#0003" }}
            contentFit="cover"
            transition={300}
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
