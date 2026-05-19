import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import {
  useWorkoutPlan,
  useWorkoutSessions,
  useStartWorkoutSession,
} from "@/lib/use-workouts";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";

export default function WorkoutDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { branding } = useTheme();

  const plan = useWorkoutPlan(id!);
  const sessions = useWorkoutSessions(id);
  const startSession = useStartWorkoutSession();

  const completedSessions =
    sessions.data?.sessions?.filter((s) => s.completedAt) || [];
  const latestSession = sessions.data?.sessions?.[0];

  const handleStart = async () => {
    if (latestSession && !latestSession.completedAt) {
      router.push(`/(tabs)/workouts/log/${latestSession.id}`);
      return;
    }
    try {
      const result = await startSession.mutateAsync(id!);
      router.push(`/(tabs)/workouts/log/${result.session.id}`);
    } catch (err) {
      console.error("Failed to start session:", err);
    }
  };

  if (plan.isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 justify-center items-center">
        <ActivityIndicator size="large" color={branding.primaryColor} />
      </SafeAreaView>
    );
  }

  if (!plan.data?.plan) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 justify-center items-center p-8">
        <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
        <Text className="text-xl font-bold text-red-500 mt-4">Not Found</Text>
      </SafeAreaView>
    );
  }

  const p = plan.data.plan;

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Header */}
        <View className="px-5 pt-4">
          <Text className="text-3xl font-bold text-gray-900">{p.name}</Text>
          {p.description && (
            <Text className="text-gray-500 mt-2">{p.description}</Text>
          )}
          <View className="flex-row items-center mt-3 space-x-3">
            <Badge
              label={`${p.exercises.length} exercises`}
              variant="info"
            />
            <Badge
              label={`${p.schedule.durationWeeks} weeks`}
              variant="info"
            />
            {completedSessions.length > 0 && (
              <Badge
                label={`${completedSessions.length} completed`}
                variant="success"
              />
            )}
          </View>
        </View>

        {/* Progress */}
        {sessions.data?.sessions && sessions.data.sessions.length > 0 && (
          <View className="px-5 mt-4">
            <ProgressBar
              progress={
                sessions.data.sessions.length > 0
                  ? completedSessions.length / sessions.data.sessions.length
                  : 0
              }
              color={branding.primaryColor}
              height={8}
              showLabel
              label="Completion"
            />
          </View>
        )}

        {/* Exercises */}
        <View className="px-5 mt-5">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            Exercises
          </Text>
          {p.exercises.map((exercise, idx) => (
            <Card key={idx} className="mb-2">
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <View className="flex-row items-center">
                    <View
                      className="w-8 h-8 rounded-full items-center justify-center mr-3"
                      style={{ backgroundColor: branding.primaryColor + "15" }}
                    >
                      <Text
                        className="text-sm font-bold"
                        style={{ color: branding.primaryColor }}
                      >
                        {idx + 1}
                      </Text>
                    </View>
                    <View>
                      <Text className="text-base font-semibold text-gray-800">
                        {exercise.name}
                      </Text>
                      <Text className="text-sm text-gray-500">
                        {exercise.sets} sets x {exercise.reps} reps
                        {exercise.rest ? ` · ${exercise.rest}s rest` : ""}
                      </Text>
                    </View>
                  </View>
                </View>
                {exercise.videoUrl && (
                  <View className="bg-blue-100 rounded-full p-2">
                    <Ionicons name="play-outline" size={18} color="#1a73e8" />
                  </View>
                )}
              </View>
            </Card>
          ))}
        </View>

        {/* Schedule */}
        <View className="px-5 mt-5">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            Schedule
          </Text>
          <Card>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
              (day, idx) => {
                const scheduleDay = p.schedule.days.find(
                  (d) => d.dayOfWeek === idx
                );
                return (
                  <View
                    key={day}
                    className={`flex-row items-center justify-between py-2 ${
                      idx < 6 ? "border-b border-gray-100" : ""
                    }`}
                  >
                    <Text className="text-sm font-semibold text-gray-600 w-10">
                      {day}
                    </Text>
                    {scheduleDay ? (
                      <Badge
                        label={`${scheduleDay.workouts} workout${scheduleDay.workouts > 1 ? "s" : ""}`}
                        variant="info"
                      />
                    ) : (
                      <Text className="text-sm text-gray-400">Rest</Text>
                    )}
                  </View>
                );
              }
            )}
          </Card>
        </View>

        {/* Recent Sessions */}
        {sessions.data?.sessions?.length ? (
          <View className="px-5 mt-5">
            <Text className="text-lg font-bold text-gray-800 mb-3">
              Recent Sessions
            </Text>
            {sessions.data.sessions.slice(0, 5).map((session) => (
              <Card
                key={session.id}
                className="mb-2"
                onPress={() =>
                  router.push(`/(tabs)/workouts/log/${session.id}`)
                }
              >
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-base font-semibold text-gray-800">
                      {new Date(session.date).toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "short",
                        day: "numeric",
                      })}
                    </Text>
                    <Text className="text-sm text-gray-500">
                      {session.completedExercises.length} exercises logged
                      {session.duration ? ` · ${session.duration} min` : ""}
                    </Text>
                  </View>
                  {session.completedAt ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={24}
                      color="#22c55e"
                    />
                  ) : (
                    <Badge label="In Progress" variant="warning" />
                  )}
                </View>
              </Card>
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* Start Button */}
      <View className="px-5 py-4 bg-white border-t border-gray-200">
        <Button
          onPress={handleStart}
          loading={startSession.isPending}
          size="lg"
          className="w-full"
        >
          {latestSession && !latestSession.completedAt
            ? "Continue Workout"
            : "Start Workout"}
        </Button>
      </View>
    </SafeAreaView>
  );
}
