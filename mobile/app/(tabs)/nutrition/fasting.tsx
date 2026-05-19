import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import {
  useCurrentFast,
  useFastingHistory,
  useStartFast,
  useStopFast,
} from "@/lib/use-nutrition";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";

const PRESET_WINDOWS = [
  { label: "16:8", hours: 16, desc: "Most popular" },
  { label: "18:6", hours: 18, desc: "Intermediate" },
  { label: "20:4", hours: 20, desc: "Advanced" },
  { label: "14:10", hours: 14, desc: "Beginner" },
  { label: "Custom", hours: 0, desc: "Set your own" },
] as const;

export default function FastingScreen() {
  const router = useRouter();
  const { branding } = useTheme();
  const currentFast = useCurrentFast();
  const history = useFastingHistory();
  const startFast = useStartFast();
  const stopFast = useStopFast();

  const [selectedHours, setSelectedHours] = useState(16);
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [customHours, setCustomHours] = useState("16");

  const fasting = currentFast.data;
  const stats = history.data?.stats;

  const handleStartFast = async () => {
    const hours = selectedHours === 0 ? parseFloat(customHours) : selectedHours;
    if (!hours || hours < 4 || hours > 72) {
      Alert.alert("Invalid", "Fasting window must be between 4 and 72 hours.");
      return;
    }
    try {
      await startFast.mutateAsync(hours);
      currentFast.refetch();
      setShowCustomPicker(false);
    } catch {
      Alert.alert("Error", "Failed to start fasting session.");
    }
  };

  const handleStopFast = async () => {
    Alert.alert("End Fast", "Are you sure you want to end your current fast?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "End Fast",
        style: "destructive",
        onPress: async () => {
          try {
            await stopFast.mutateAsync();
            currentFast.refetch();
            history.refetch();
          } catch {
            Alert.alert("Error", "Failed to end fasting session.");
          }
        },
      },
    ]);
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        {/* Active Fasting Session */}
        {currentFast.isLoading ? (
          <Card className="items-center py-8">
            <ActivityIndicator size="large" color={branding.primaryColor} />
          </Card>
        ) : fasting?.active ? (
          <Card className="bg-purple-50 border-purple-200 mb-6">
            <View className="items-center">
              <Text className="text-sm font-semibold text-purple-700 uppercase tracking-wider mb-2">
                Currently Fasting
              </Text>
              <Text className="text-5xl font-bold text-purple-900 mb-2">
                {fasting.elapsedHours?.toFixed(1)}h
              </Text>
              <Text className="text-purple-600 text-base mb-3">elapsed</Text>

              <ProgressBar
                progress={(fasting.percentComplete || 0) / 100}
                color="#7c3aed"
                height={10}
              />

              <View className="flex-row justify-between w-full mt-4">
                <View className="items-center flex-1">
                  <Text className="text-xs text-purple-500 uppercase">Started</Text>
                  <Text className="text-lg font-bold text-purple-900">
                    {fasting.session ? formatTime(fasting.session.startTime) : "--:--"}
                  </Text>
                </View>
                <View className="items-center flex-1">
                  <Text className="text-xs text-purple-500 uppercase">Target End</Text>
                  <Text className="text-lg font-bold text-purple-900">
                    {fasting.endTime ? formatTime(fasting.endTime) : "--:--"}
                  </Text>
                </View>
                <View className="items-center flex-1">
                  <Text className="text-xs text-purple-500 uppercase">Remaining</Text>
                  <Text className="text-lg font-bold text-purple-900">
                    {fasting.remainingHours?.toFixed(1)}h
                  </Text>
                </View>
              </View>

              <View className="flex-row w-full mt-4 space-x-3">
                <Text className="text-sm text-purple-600 text-center flex-1">
                  Eating window: {fasting.targetHours ? `${24 - fasting.targetHours}h` : "8h"}
                </Text>
              </View>

              <Button
                onPress={handleStopFast}
                variant="outline"
                className="mt-4 w-full"
                loading={stopFast.isPending}
              >
                End Fast
              </Button>
            </View>
          </Card>
        ) : (
          /* Start Fasting Section */
          <View className="mb-6">
            <Text className="text-lg font-bold text-gray-800 mb-3">
              Start Fasting
            </Text>
            <Text className="text-sm text-gray-500 mb-4">
              Choose your fasting window. Intermittent fasting can help with weight management,
              insulin sensitivity, and cellular repair.
            </Text>

            {/* Preset windows */}
            <View className="flex-row flex-wrap mb-4">
              {PRESET_WINDOWS.map((preset) => (
                <TouchableOpacity
                  key={preset.label}
                  onPress={() => {
                    if (preset.label === "Custom") {
                      setShowCustomPicker(true);
                    } else {
                      setSelectedHours(preset.hours);
                      setShowCustomPicker(false);
                    }
                  }}
                  className={`m-1 px-4 py-3 rounded-xl border ${
                    (preset.label !== "Custom" && selectedHours === preset.hours) ||
                    (preset.label === "Custom" && showCustomPicker)
                      ? "bg-purple-100 border-purple-400"
                      : "bg-white border-gray-200"
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${
                      (preset.label !== "Custom" && selectedHours === preset.hours) ||
                      (preset.label === "Custom" && showCustomPicker)
                        ? "text-purple-800"
                        : "text-gray-700"
                    }`}
                  >
                    {preset.label}
                  </Text>
                  <Text className="text-xs text-gray-500">{preset.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Custom hours input */}
            {showCustomPicker && (
              <View className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
                <Text className="text-sm font-semibold text-gray-600 mb-2">Custom Hours</Text>
                <View className="flex-row items-center space-x-3">
                  <View className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-4 py-3">
                    <TextInput
                      className="text-2xl font-bold text-center text-gray-800"
                      keyboardType="numeric"
                      value={customHours}
                      onChangeText={setCustomHours}
                      placeholder="16"
                    />
                  </View>
                  <Text className="text-gray-500 font-semibold">hours</Text>
                </View>
              </View>
            )}

            <Button
              onPress={handleStartFast}
              loading={startFast.isPending}
              size="lg"
              className="w-full"
            >
              {selectedHours > 0
                ? `Start ${selectedHours}-Hour Fast`
                : `Start ${customHours || "0"}-Hour Fast`}
            </Button>
          </View>
        )}

        {/* Fasting History */}
        <View className="mt-4">
          <Text className="text-lg font-bold text-gray-800 mb-3">History</Text>

          {stats && (
            <View className="flex-row space-x-3 mb-4">
              <Card className="flex-1 items-center">
                <Text className="text-2xl font-bold text-gray-800">{stats.totalFasts}</Text>
                <Text className="text-xs text-gray-500">Total Fasts</Text>
              </Card>
              <Card className="flex-1 items-center">
                <Text className="text-2xl font-bold text-gray-800">
                  {stats.averageHours}h
                </Text>
                <Text className="text-xs text-gray-500">Avg Length</Text>
              </Card>
              <Card className="flex-1 items-center">
                <Text className="text-2xl font-bold text-gray-800">
                  {stats.longestStreak}d
                </Text>
                <Text className="text-xs text-gray-500">Best Streak</Text>
              </Card>
            </View>
          )}

          {history.isLoading ? (
            <Card className="items-center py-4">
              <ActivityIndicator size="small" color={branding.primaryColor} />
            </Card>
          ) : history.data?.sessions && history.data.sessions.length > 0 ? (
            history.data.sessions.map((session) => (
              <Card key={session.id} className="mb-2">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-sm font-semibold text-gray-800">
                      {new Date(session.startTime).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </Text>
                    <Text className="text-xs text-gray-500">
                      {formatTime(session.startTime)}
                      {session.endTime ? ` → ${formatTime(session.endTime)}` : " · In progress"}
                    </Text>
                  </View>
                  <View className="items-end">
                    {session.endTime ? (
                      <Text className="text-sm font-bold text-gray-700">
                        {(
                          (new Date(session.endTime).getTime() -
                            new Date(session.startTime).getTime()) /
                          3600000
                        ).toFixed(1)}
                        h
                      </Text>
                    ) : (
                      <Text className="text-sm font-bold text-purple-600">Active</Text>
                    )}
                    <Text className="text-xs text-gray-400">{session.targetHours}h target</Text>
                  </View>
                </View>
              </Card>
            ))
          ) : (
            <Card className="items-center py-4">
              <Text className="text-gray-400">No fasting history yet</Text>
            </Card>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
