import { ScrollView, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { Header } from "@/components/ui";
import { WHATS_NEW } from "@/lib/whats-new";
import { useSettingsStore } from "@/store/settings";

export default function WhatsNewScreen() {
  const accent = useThemeColor("accent");

  useEffect(() => {
    useSettingsStore.setState({ whatsNewSeen: WHATS_NEW.id });
  }, []);

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <Header title="What's new" />
      <ScrollView contentContainerClassName="px-6 pb-48">
        {WHATS_NEW.changes.map((c) => (
          <View key={c.title} className="flex-row mb-2.5 rounded-2xl bg-white/10 p-4">
            <Ionicons name={c.icon} size={22} color={accent} />
            <View className="flex-1 ml-3.5">
              <Text className="text-foreground font-semibold">{c.title}</Text>
              <Text className="text-muted text-sm font-regular mt-1 leading-5">{c.text}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
