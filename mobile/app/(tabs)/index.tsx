import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";
import { useTodayWorkout } from "@/lib/use-workouts";
import { useTodayMeals } from "@/lib/use-nutrition";
import { useTodayPrepGuide } from "@/lib/use-prep-guide";
import { useHabits, useLogHabit } from "@/lib/use-progress";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PrepTask } from "@/components/nutrition/PrepTask";

export default function HomeScreen() {
  const router = useRouter();
  const { branding } = useTheme();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const todayWorkout = useTodayWorkout();
  const todayMeals = useTodayMeals();
  const todayPrep = useTodayPrepGuide();
  const habits = useHabits();
  const logHabit = useLogHabit();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      todayWorkout.refetch(),
      todayMeals.refetch(),
      todayPrep.refetch(),
      habits.refetch(),
    ]);
    setRefreshing(false);
  }, [todayWorkout, todayMeals, todayPrep, habits]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const today = new Date().toISOString().split("T")[0];

  const allPrepTasks = todayPrep.data?.prepTasks?.flatMap((p) => p.tasks) || [];
  const completedPrep = allPrepTasks.filter((t) => t.completed).length;

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={branding.primaryColor}
          />
        }
      >
        {/* Greeting + Motivational */}
        <View className="px-5 pt-4 pb-2">
          <Text className="text-3xl font-bold text-gray-900">
            {getGreeting()}, {user?.displayName || "Athlete"}!
          </Text>
          <Text className="text-base text-gray-500 mt-1">
            Let's make today count. Here's your plan.
          </Text>
        </View>

        {/* Today's Workout */}
        <View className="px-5 mt-4">
          <Text className="text-lg font-bold text-gray-800 mb-2">
            Today's Workout
          </Text>
          {todayWorkout.isLoading ? (
            <Card className="items-center py-4">
              <ActivityIndicator size="small" color={branding.primaryColor} />
            </Card>
          ) : todayWorkout.data?.plan ? (
            <Card
              onPress={() => {
                if (todayWorkout.data?.session) {
                  router.push(
                    `/(tabs)/workouts/log/${todayWorkout.data.session.id}`
                  );
                } else if (todayWorkout.data?.plan) {
                  router.push(`/(tabs)/workouts/${todayWorkout.data.plan.id}`);
                }
              }}
              className="border-l-4"
              style={{ borderLeftColor: branding.primaryColor }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-xl font-bold text-gray-900">
                    {todayWorkout.data.plan.name}
                  </Text>
                  <Text className="text-gray-500 mt-1">
                    {todayWorkout.data.plan.exercises.length} exercises
                    {todayWorkout.data.session?.duration
                      ? ` · ${todayWorkout.data.session.duration} min`
                      : ""}
                  </Text>
                </View>
                <View
                  className="w-12 h-12 rounded-full items-center justify-center"
                  style={{ backgroundColor: branding.primaryColor + "20" }}
                >
                  <Ionicons
                    name="play"
                    size={24}
                    color={branding.primaryColor}
                  />
                </View>
              </View>
            </Card>
          ) : (
            <Card className="items-center py-6">
              <Ionicons name="fitness-outline" size={40} color="#d1d5db" />
              <Text className="text-gray-400 mt-2">Rest day</Text>
              <Text className="text-gray-400 text-sm">
                No workout scheduled for today
              </Text>
            </Card>
          )}
        </View>

        {/* Morning Prep Tasks */}
        {allPrepTasks.length > 0 && (
          <View className="px-5 mt-5">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-lg font-bold text-gray-800">
                Morning Prep
              </Text>
              <Badge
                label={`${completedPrep}/${allPrepTasks.length}`}
                variant={completedPrep === allPrepTasks.length ? "success" : "info"}
              />
            </View>
            {todayPrep.data?.prepTasks?.map((prep) =>
              prep.tasks.map((task, tIdx) => (
                <PrepTask
                  key={`${prep.id}-${tIdx}`}
                  description={task.description}
                  timeEstimate={task.timeEstimate || task.timeOfDay}
                  prepAdvice={task.prepAdvice}
                  completed={task.completed}
                  index={tIdx}
                  onToggle={() => {
                    // Optimistic toggle via hook
                  }}
                />
              ))
            )}
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/nutrition/prep-guide")}
              className="flex-row items-center justify-center mt-1 py-2"
            >
              <Text className="text-primary font-semibold">
                View full prep guide
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={branding.primaryColor}
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Today's Meals */}
        <View className="px-5 mt-5">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-lg font-bold text-gray-800">
              Today's Meals
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/nutrition")}
            >
              <Text className="text-primary font-semibold text-sm">
                View all
              </Text>
            </TouchableOpacity>
          </View>
          {todayMeals.isLoading ? (
            <Card className="items-center py-4">
              <ActivityIndicator size="small" color={branding.primaryColor} />
            </Card>
          ) : todayMeals.data?.meals?.length ? (
            todayMeals.data.meals
              .slice(0, 4)
              .map((meal, idx) => (
                <Card key={idx} className="mb-2">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1">
                      <Text className="text-base font-semibold text-gray-800">
                        {meal.name}
                      </Text>
                      <Text className="text-sm text-gray-500 mt-0.5">
                        {meal.calories} cal · P:{meal.macros.protein}g C:
                        {meal.macros.carbs}g F:{meal.macros.fat}g
                      </Text>
                    </View>
                    <Ionicons
                      name="restaurant-outline"
                      size={20}
                      color={branding.primaryColor}
                    />
                  </View>
                </Card>
              ))
          ) : (
            <Card className="items-center py-4">
              <Text className="text-gray-400">No meals planned for today</Text>
            </Card>
          )}
        </View>

        {/* Habits */}
        <View className="px-5 mt-5">
          <Text className="text-lg font-bold text-gray-800 mb-2">Habits</Text>
          {habits.isLoading ? (
            <Card className="items-center py-4">
              <ActivityIndicator size="small" color={branding.primaryColor} />
            </Card>
          ) : habits.data?.habits?.length ? (
            habits.data.habits.map((habit) => (
              <Card key={habit.id} className="mb-2">
                <View>
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center">
                      <Ionicons
                        name={
                          habit.category === "WATER"
                            ? "water-outline"
                            : habit.category === "STEPS"
                            ? "footsteps-outline"
                            : habit.category === "SLEEP"
                            ? "moon-outline"
                            : "checkmark-circle-outline"
                        }
                        size={20}
                        color={branding.primaryColor}
                      />
                      <Text className="ml-2 text-base font-semibold text-gray-800">
                        {habit.name}
                      </Text>
                    </View>
                    <Text className="text-sm text-gray-500">
                      {habit.currentValue} / {habit.targetValue} {habit.unit}
                    </Text>
                  </View>
                  <ProgressBar
                    progress={Math.min(
                      habit.currentValue / habit.targetValue,
                      1
                    )}
                    color={branding.secondaryColor}
                    height={6}
                  />
                  {habit.streak > 0 && (
                    <View className="flex-row items-center mt-2">
                      <Ionicons
                        name="flame-outline"
                        size={14}
                        color="#f59e0b"
                      />
                      <Text className="ml-1 text-xs text-amber-600">
                        {habit.streak} day streak
                      </Text>
                    </View>
                  )}
                </View>
              </Card>
            ))
          ) : (
            <Card className="items-center py-4">
              <Text className="text-gray-400">No habits assigned yet</Text>
            </Card>
          )}
        </View>

        {/* Quick Actions */}
        <View className="px-5 mt-5">
          <Text className="text-lg font-bold text-gray-800 mb-2">
            Quick Actions
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {[
              {
                icon: "camera-outline",
                label: "Log Food",
                route: "/(tabs)/nutrition/log",
              },
              {
                icon: "barbell-outline",
                label: "Workouts",
                route: "/(tabs)/workouts",
              },
              {
                icon: "cart-outline",
                label: "Grocery List",
                route: "/(tabs)/nutrition/grocery",
              },
              {
                icon: "trending-up-outline",
                label: "Progress",
                route: "/(tabs)/progress",
              },
            ].map((action) => (
              <TouchableOpacity
                key={action.label}
                onPress={() => router.push(action.route as any)}
                className="bg-white border border-gray-200 rounded-xl px-4 py-3 flex-row items-center flex-1 min-w-[45%]"
              >
                <Ionicons
                  name={action.icon as any}
                  size={20}
                  color={branding.primaryColor}
                />
                <Text className="ml-2 text-sm font-semibold text-gray-700">
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
