import { Tabs } from "expo-router";

/** The main tabs stay open once visited. Their bar is drawn one level up, together with the mini player. */
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={() => null}
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: "#23262c" },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="favorites" />
      <Tabs.Screen name="playlists" />
    </Tabs>
  );
}
