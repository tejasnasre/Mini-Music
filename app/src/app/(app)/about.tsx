import { Linking, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Constants from "expo-constants";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";

import { Header } from "@/components/ui";

const REPO_URL = "https://github.com/tejasnasre/mini-music-app";

function Paragraph({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mb-6">
      <Text className="text-foreground text-base font-semibold">{title}</Text>
      <Text className="text-muted text-sm font-regular leading-6 mt-1.5">{children}</Text>
    </View>
  );
}

function LinkButton({ icon, label, url }: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  url: string;
}) {
  return (
    <TouchableOpacity
      onPress={() => void Linking.openURL(url)}
      activeOpacity={0.8}
      accessibilityRole="link"
      className="self-start flex-row items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 mb-8"
    >
      <Ionicons name={icon} size={16} color="#fff" />
      <Text className="text-foreground text-xs font-semibold">{label}</Text>
    </TouchableOpacity>
  );
}

export default function AboutScreen() {
  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <Header title="About" subtitle={`Mini Music ${Constants.expoConfig?.version ?? ""}`.trim()} />
      <ScrollView contentContainerClassName="px-6 pt-2 pb-48">
        <Paragraph title="Mini Music">
          Charts and new releases in eight languages, lyrics that follow the song, your own
          playlists, and downloads for when you&apos;re offline.
        </Paragraph>
        <LinkButton icon="logo-github" label="View the code on GitHub" url={REPO_URL} />

        <Paragraph title="Where the music comes from">
          Songs, covers and details come from JioSaavn through an unofficial API. Lyrics come from
          LRCLIB. Mini Music isn&apos;t affiliated with either of them, and doesn&apos;t upload or
          host any music itself.
        </Paragraph>

        <Paragraph title="Copyright">
          If you own the rights to something shown here and want it removed, open an issue on
          GitHub. Say what it is and where it appears in the app, confirm that you own the rights
          or act for the owner, and that the information is accurate. Issues are public, so
          don&apos;t include private contact details.
        </Paragraph>
        <LinkButton icon="flag-outline" label="Report a copyright problem" url={`${REPO_URL}/issues/new`} />
      </ScrollView>
    </View>
  );
}
