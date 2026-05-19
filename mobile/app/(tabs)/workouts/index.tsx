import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import { useWorkoutPlans, useWorkoutSessions, WorkoutPlan } from "@/lib/use-workouts";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";

export default function WorkoutsList() {
  const router = useRouter();
  const { branding } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"active" | "archived">("active");

  const plans = useWorkoutPlans();
  const sessions = useWorkoutSessions();

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([plans.refetch(), sessions.refetch()]);
    setRefreshing(false);
  };

  const filteredPlans = (plans.data?.plans || []).filter((p: WorkoutPlan) =>
    filter === "active" ? !p.isTemplate : p.isTemplate
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <View className="px-5 pt-4 flex-row space-x-2">
        {["active", "archived"].map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f as "active" | "archived")}
            className={`px-4 py-2 rounded-full ${
              filter === f ? "bg-primary" : "bg-white border border-gray-200"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                filter === f ? "text-white" : "text-gray-600"
              }`}
            >
              {f === "active" ? "Active Plans" : "Archived"}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/workouts/exercises")}
          className="ml-auto bg-white border border-gray-200 rounded-full px-4 py-2 flex-row items-center"
        >
          <Ionicons name="search-outline" size={16} color={branding.primaryColor} />
          <Text className="ml-1 text-sm font-semibold text-primary">Exercises</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredPlans}
        keyExtractor={(item) => item.id}
        className="flex-1 px-5 mt-3"
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={branding.primaryColor}
          />
        }
        ListEmptyComponent={
          <View className="items-center py-20">
            <Ionicons name="barbell-outline" size={64} color="#d1d5db" />
            <Text className="text-xl text-gray-400 mt-4 text-center">
              No workout plans yet
            </Text>
            <Text className="text-gray-400 text-sm mt-1 text-center">
              Your coach will assign workout plans here
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const planSessions = sessions.data?.sessions?.filter(
            (s) => s.planId === item.id
          ) || [];
          const completedSessions = planSessions.filter((s) => s.completedAt);
          const progress =
            planSessions.length > 0
              ? completedSessions.length / planSessions.length
              : 0;

          return (
            <Card
              className="mb-3"
              onPress={() => router.push(`/(tabs)/workouts/${item.id}`)}
            >
              <View className="flex-row items-start justify-between">
                <View className="flex-1">
                  <Text className="text-xl font-bold text-gray-900">
                    {item.name}
                  </Text>
                  {item.description && (
                    <Text className="text-gray-500 mt-1" numberOfLines={2}>
                      {item.description}
                    </Text>
                  )}
                  <View className="flex-row items-center mt-2 space-x-3">
                    <View className="flex-row items-center">
                      <Ionicons
                        name="fitness-outline"
                        size={14}
                        color="#6b7280"
                      />
                      <Text className="ml-1 text-xs text-gray-500">
                        {item.exercises.length} exercises
                      </Text>
                    </View>
                    <View className="flex-row items-center">
                      <Ionicons
                        name="calendar-outline"
                        size={14}
                        color="#6b7280"
                      />
                      <Text className="ml-1 text-xs text-gray-500">
                        {item.schedule.durationWeeks} weeks
                      </Text>
                    </View>
                  </View>
                  {planSessions.length > 0 && (
                    <View className="mt-3">
                      <ProgressBar
                        progress={progress}
                        color={branding.primaryColor}
                        height={4}
                      />
                      <Text className="text-xs text-gray-400 mt-1">
                        {completedSessions.length}/{planSessions.length} sessions
                      </Text>
                    </View>
                  )}
                </View>
                <Badge
                  label={item.isTemplate ? "Archived" : "Active"}
                  variant={item.isTemplate ? "default" : "success"}
                  className="ml-2"
                />
              </View>
            </Card>
          );
        }}
      />
    </SafeAreaView>
  );
}
