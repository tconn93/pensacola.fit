import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api-client";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface WodExercise {
  name: string;
  sets?: number;
  reps?: number;
  rest?: number;
  videoUrl?: string;
  exerciseId?: string;
  notes?: string;
}

interface Wod {
  id: string;
  gymId: string;
  coachId: string;
  name: string;
  description?: string;
  exercises: WodExercise[];
  difficulty: string;
  date: string;
  createdAt: string;
  coach: { id: string; email: string; profile: any };
}

export default function WodScreen() {
  const router = useRouter();
  const { branding } = useTheme();
  const { token } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const todayWod = useQuery({
    queryKey: ["wod", "today"],
    queryFn: () => apiFetch<{ wod: Wod | null }>("/api/wod/today", token),
    enabled: !!token,
  });

  const wodHistory = useQuery({
    queryKey: ["wod", "history"],
    queryFn: () => apiFetch<{ data: Wod[]; nextCursor: string | null }>("/api/wod/history", token),
    enabled: !!token,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([todayWod.refetch(), wodHistory.refetch()]);
    setRefreshing(false);
  }, [todayWod, wodHistory]);

  const wod = todayWod.data?.wod;
  const history = wodHistory.data?.data || [];

  const difficultyColor = (d: string) => {
    switch (d) {
      case "BEGINNER": return "bg-green-100 border-green-300";
      case "INTERMEDIATE": return "bg-yellow-100 border-yellow-300";
      case "ADVANCED": return "bg-red-100 border-red-300";
      default: return "bg-gray-100 border-gray-200";
    }
  };

  const difficultyTextColor = (d: string) => {
    switch (d) {
      case "BEGINNER": return "text-green-700";
      case "INTERMEDIATE": return "text-yellow-700";
      case "ADVANCED": return "text-red-700";
      default: return "text-gray-500";
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={branding.primaryColor} />
        }
      >
        {/* Header */}
        <View className="px-5 pt-4">
          <Text className="text-2xl font-bold text-gray-900">Workout of the Day</Text>
          <Text className="text-sm text-gray-500 mt-1">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </Text>
        </View>

        {/* Today's WOD */}
        {todayWod.isLoading ? (
          <View className="px-5 mt-6">
            <Card className="items-center py-8">
              <ActivityIndicator size="large" color={branding.primaryColor} />
            </Card>
          </View>
        ) : wod ? (
          <View className="px-5 mt-4">
            <Card
              className="border-l-4"
              style={{ borderLeftColor: branding.primaryColor }}
            >
              <View className="flex-row items-start justify-between mb-3">
                <View className="flex-1">
                  <Text className="text-xl font-bold text-gray-900">{wod.name}</Text>
                  {wod.description && (
                    <Text className="text-gray-500 mt-1">{wod.description}</Text>
                  )}
                  <Text className="text-xs text-gray-400 mt-1">
                    By {wod.coach?.profile?.name || wod.coach?.email || "Coach"}
                  </Text>
                </View>
                <Badge
                  label={wod.difficulty.charAt(0) + wod.difficulty.slice(1).toLowerCase()}
                  variant="default"
                  className={`${difficultyColor(wod.difficulty)}`}
                />
              </View>

              {/* Exercises */}
              {wod.exercises.map((ex, idx) => (
                <View
                  key={idx}
                  className="bg-gray-50 rounded-lg p-3 mb-2"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-base font-semibold text-gray-800">
                      {idx + 1}. {ex.name}
                    </Text>
                    {ex.sets && ex.reps && (
                      <Text className="text-sm font-medium text-gray-600">
                        {ex.sets} x {ex.reps}
                      </Text>
                    )}
                  </View>
                  {(ex.rest || ex.notes) && (
                    <Text className="text-xs text-gray-400 mt-1">
                      {ex.rest ? `Rest: ${ex.rest}s` : ""}
                      {ex.rest && ex.notes ? " · " : ""}
                      {ex.notes || ""}
                    </Text>
                  )}
                </View>
              ))}

              {/* Start WOD Button */}
              <TouchableOpacity
                onPress={() => {
                  Alert.alert("Start WOD", "Begin logging this workout?", [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Start",
                      onPress: () => router.push("/(tabs)/workouts"),
                    },
                  ]);
                }}
                className="mt-3 py-4 rounded-xl items-center"
                style={{ backgroundColor: branding.primaryColor }}
              >
                <View className="flex-row items-center">
                  <Ionicons name="play" size={20} color="white" />
                  <Text className="text-white font-bold text-lg ml-2">
                    Start WOD
                  </Text>
                </View>
              </TouchableOpacity>
            </Card>
          </View>
        ) : (
          <View className="px-5 mt-6">
            <Card className="items-center py-8">
              <Ionicons name="fitness-outline" size={48} color="#d1d5db" />
              <Text className="text-gray-400 mt-3 text-lg">No WOD Today</Text>
              <Text className="text-gray-400 text-sm mt-1">
                Your coach hasn't set today's workout yet
              </Text>
            </Card>
          </View>
        )}

        {/* WOD History */}
        <View className="px-5 mt-6">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            Recent WODs
          </Text>
          {wodHistory.isLoading ? (
            <ActivityIndicator size="small" color={branding.primaryColor} />
          ) : history.length > 0 ? (
            history.map((w) => (
              <Card key={w.id} className="mb-2">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-gray-800">
                      {w.name}
                    </Text>
                    <Text className="text-sm text-gray-500 mt-0.5">
                      {new Date(w.date).toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}
                      {" · "}{w.exercises.length} exercises
                    </Text>
                  </View>
                  <View className="flex-row items-center">
                    <Badge
                      label={w.difficulty.charAt(0) + w.difficulty.slice(1).toLowerCase()}
                      variant="default"
                      className={`${difficultyColor(w.difficulty)}`}
                    />
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#9ca3af"
                      className="ml-2"
                    />
                  </View>
                </View>
              </Card>
            ))
          ) : (
            <Card className="items-center py-4">
              <Text className="text-gray-400">No WOD history yet</Text>
            </Card>
          )}
        </View>

        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
}
