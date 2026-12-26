import { View, Text, Switch, ScrollView, Pressable, Platform, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Directory } from "expo-file-system";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { QUALITIES, useSettingsStore } from "@/store/settings";
import { Header } from "@/components/ui";
import { openScreen } from "@/lib/screens";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mb-6">
      <Text className="text-muted text-xs font-semibold mb-2 ml-1">{title}</Text>
      <View className="gap-2.5">{children}</View>
    </View>
  );
}

function Card({ title, text, right, children }: {
  title: string;
  text: string;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <View className="rounded-2xl bg-white/10 p-4">
      <View className="flex-row items-center">
        <View className="flex-1 pr-4">
          <Text className="text-foreground font-semibold">{title}</Text>
          <Text className="text-muted text-xs font-regular mt-1">{text}</Text>
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

function Toggle({ label, value, disabled, onChange }: {
  label: string;
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  const accent = useThemeColor("accent");
  return (
    <Switch
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ true: accent, false: "#666a75" }}
      thumbColor="#ffffff"
    />
  );
}

/** One choice out of a few, as a row of pills. */
function Choice<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View className="flex-row flex-wrap gap-2 mt-3">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            className={`h-9 px-4 rounded-full items-center justify-center ${on ? "bg-accent" : "bg-white/10"}`}
          >
            <Text className={`text-[13px] font-semibold ${on ? "text-accent-foreground" : "text-foreground"}`}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function LinkRow({ icon, label, onPress }: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
}) {
  const muted = useThemeColor("muted");
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      className="flex-row items-center rounded-2xl bg-white/10 p-4"
    >
      <Ionicons name={icon} size={20} color="#fff" />
      <Text className="flex-1 text-foreground font-semibold ml-3">{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={muted} />
    </TouchableOpacity>
  );
}

async function pickPhoneFolder() {
  try {
    const folder = await Directory.pickDirectoryAsync();
    useSettingsStore.setState({ phoneFolder: { uri: folder.uri, name: folder.name } });
  } catch (err: unknown) {
    // Closing the picker without a choice also ends up here
    console.log("[Settings] No folder picked:", err instanceof Error ? err.message : err);
  }
}

export default function SettingsScreen() {
  const s = useSettingsStore();
  const set = useSettingsStore.setState;

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="auto" />
      <Header title="Settings" />
      <ScrollView contentContainerClassName="px-6 pb-48">
        <Section title="Playback">
          <Card
            title="Auto-open full player"
            text="Expand the player automatically when a song starts."
            right={
              <Toggle label="Auto-open full player" value={s.autoOpenPlayer} onChange={s.setAutoOpenPlayer} />
            }
          />
          <Card
            title="Auto add similar songs"
            text="Keep the music going when the queue is about to end."
            right={
              <Toggle
                label="Auto add similar songs"
                value={s.autoAddSimilar}
                onChange={(autoAddSimilar) => set({ autoAddSimilar })}
              />
            }
          />
        </Section>

        <Section title="Downloads">
          <Card
            title="Quality"
            text="If a song doesn't come in this quality, the next best one is used."
          >
            <Choice
              value={s.downloadQuality}
              onChange={(downloadQuality) => set({ downloadQuality })}
              options={[
                { value: "ask", label: "Always ask" },
                ...QUALITIES.map((q) => ({ value: q, label: q.replace("kbps", " kbps") })),
              ]}
            />
          </Card>
          <Card
            title="Lyrics in downloaded files"
            text="Other music players can show these. Synced lyrics follow the song."
          >
            <Choice
              value={s.embedLyrics}
              onChange={(embedLyrics) => set({ embedLyrics })}
              options={[
                { value: "synced", label: "Synced" },
                { value: "plain", label: "Plain text" },
                { value: "off", label: "Off" },
              ]}
            />
          </Card>
          {Platform.OS === "android" && (
            <>
              <Card
                title="Copy to a phone folder"
                text={
                  s.phoneFolder
                    ? `New downloads are also saved to “${s.phoneFolder.name}”.`
                    : "Downloads stay inside the app. Pick a folder to use the files elsewhere too."
                }
              >
                <View className="flex-row gap-2 mt-3">
                  <TouchableOpacity
                    onPress={pickPhoneFolder}
                    accessibilityRole="button"
                    className="h-9 px-4 rounded-full bg-white/10 items-center justify-center"
                  >
                    <Text className="text-foreground text-[13px] font-semibold">
                      {s.phoneFolder ? "Change folder" : "Pick a folder"}
                    </Text>
                  </TouchableOpacity>
                  {s.phoneFolder && (
                    <TouchableOpacity
                      onPress={() => set({ phoneFolder: null })}
                      accessibilityRole="button"
                      className="h-9 px-4 rounded-full bg-white/10 items-center justify-center"
                    >
                      <Text className="text-foreground text-[13px] font-semibold">Stop copying</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </Card>
              <Card
                title="Save a .lrc lyrics file"
                text="Put synced lyrics next to each song in the phone folder."
                right={
                  <Toggle
                    label="Save a .lrc lyrics file"
                    value={s.saveLrc && Boolean(s.phoneFolder)}
                    disabled={!s.phoneFolder}
                    onChange={(saveLrc) => set({ saveLrc })}
                  />
                }
              />
            </>
          )}
        </Section>

        <Section title="More">
          <LinkRow icon="notifications-outline" label="What's new" onPress={() => openScreen("/(app)/whats-new")} />
          <LinkRow icon="information-circle-outline" label="About Mini Music" onPress={() => openScreen("/(app)/about")} />
        </Section>
      </ScrollView>
    </View>
  );
}
