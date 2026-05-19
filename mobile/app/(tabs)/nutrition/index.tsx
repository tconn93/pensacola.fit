import React, { useState } from "react";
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
import { useTheme } from "@/lib/theme";
import { useTodayMeals, useDailyNutritionLog, useFoodEntries } from "@/lib/use-nutrition";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { MacroCircle } from "@/components/nutrition/MacroCircle";
import { MealCard } from "@/components/nutrition/MealCard";

export default function NutritionDashboard() {
  const router = useRouter();
  const { branding } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date().toISOString().split("T")[0];
  const todayMeals = useTodayMeals();
  const dailyLog = useDailyNutritionLog(today);
  const foodEntries = useFoodEntries(today);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([todayMeals.refetch(), dailyLog.refetch(), foodEntries.refetch()]);
    setRefreshing(false);
  };

  const log = dailyLog.data?.log;
  const entries = foodEntries.data?.entries || [];

  const totalCal = log?.totalCalories || entries.reduce((sum, e) => sum + (e.calories || 0), 0);
  const targetCal = log?.targetCalories || 2200;
  const targetMacros = log?.targetMacros || { protein: 180, carbs: 220, fat: 65 };
  const totalMacros = log?.totalMacros || {
    protein: entries.reduce((s, e) => s + (e.macros?.protein || 0), 0),
    carbs: entries.reduce((s, e) => s + (e.macros?.carbs || 0), 0),
    fat: entries.reduce((s, e) => s + (e.macros?.fat || 0), 0),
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
        {/* Calorie Summary */}
        <View className="px-5 pt-4">
          <Card>
            <Text className="text-lg font-bold text-gray-800 mb-3">
              Daily Calories
            </Text>
            <View className="flex-row items-end justify-between mb-3">
              <Text className="text-4xl font-bold text-gray-900">
                {Math.round(totalCal)}
              </Text>
              <Text className="text-gray-500 text-lg mb-1">
                / {targetCal} cal
              </Text>
            </View>
            <ProgressBar
              progress={Math.min(totalCal / targetCal, 1)}
              color={totalCal > targetCal ? "#ef4444" : branding.secondaryColor}
              height={10}
            />
            {totalCal > targetCal && (
              <Text className="text-red-500 text-sm mt-1">
                Over by {Math.round(totalCal - targetCal)} cal
              </Text>
            )}
          </Card>
        </View>

        {/* Macros */}
        <View className="px-5 mt-4">
          <Text className="text-lg font-bold text-gray-800 mb-3">Macros</Text>
          <View className="flex-row justify-between">
            <MacroCircle
              value={totalMacros.protein}
              target={targetMacros.protein}
              label="Protein"
              color="#ef4444"
              unit="g"
              size={100}
            />
            <MacroCircle
              value={totalMacros.carbs}
              target={targetMacros.carbs}
              label="Carbs"
              color="#f59e0b"
              unit="g"
              size={100}
            />
            <MacroCircle
              value={totalMacros.fat}
              target={targetMacros.fat}
              label="Fat"
              color="#3b82f6"
              unit="g"
              size={100}
            />
          </View>
        </View>

        {/* Quick Actions */}
        <View className="px-5 mt-5">
          <View className="flex-row space-x-3">
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/nutrition/log")}
              className="flex-1 bg-white border border-gray-200 rounded-xl p-4 items-center"
            >
              <Ionicons name="camera-outline" size={28} color={branding.primaryColor} />
              <Text className="text-sm font-semibold text-gray-700 mt-2">Log Food</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/nutrition/plans")}
              className="flex-1 bg-white border border-gray-200 rounded-xl p-4 items-center"
            >
              <Ionicons name="calendar-outline" size={28} color={branding.secondaryColor} />
              <Text className="text-sm font-semibold text-gray-700 mt-2">Meal Plans</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/nutrition/grocery")}
              className="flex-1 bg-white border border-gray-200 rounded-xl p-4 items-center"
            >
              <Ionicons name="cart-outline" size={28} color="#f59e0b" />
              <Text className="text-sm font-semibold text-gray-700 mt-2">Grocery List</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/nutrition/prep-guide")}
              className="flex-1 bg-white border border-gray-200 rounded-xl p-4 items-center"
            >
              <Ionicons name="sunny-outline" size={28} color="#8b5cf6" />
              <Text className="text-sm font-semibold text-gray-700 mt-2">Prep Guide</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Today's Meals */}
        <View className="px-5 mt-5">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            Today's Meals
          </Text>
          {todayMeals.isLoading ? (
            <Card className="items-center py-4">
              <ActivityIndicator size="small" color={branding.primaryColor} />
            </Card>
          ) : todayMeals.data?.meals?.length ? (
            todayMeals.data.meals.map((meal, idx) => (
              <MealCard
                key={idx}
                mealType={
                  idx === 0
                    ? "Breakfast"
                    : idx === 1
                    ? "Lunch"
                    : idx === 2
                    ? "Dinner"
                    : "Snack"
                }
                name={meal.name}
                calories={meal.calories}
                macros={meal.macros}
                ingredients={meal.ingredients?.map((i) => i.name)}
                instructions={meal.instructions}
              />
            ))
          ) : (
            <Card className="items-center py-4">
              <Text className="text-gray-400">No meals planned for today</Text>
            </Card>
          )}
        </View>

        {/* Recent Food Entries */}
        {entries.length > 0 && (
          <View className="px-5 mt-5">
            <Text className="text-lg font-bold text-gray-800 mb-3">
              Today's Log
            </Text>
            {entries.map((entry) => (
              <Card key={entry.id} className="mb-2">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-gray-800">
                      {entry.foodName}
                    </Text>
                    <View className="flex-row items-center mt-0.5 space-x-3">
                      {entry.mealType && (
                        <Badge label={entry.mealType} variant="info" size="sm" />
                      )}
                      <Text className="text-sm text-gray-500">
                        {entry.calories} cal
                        {entry.servingQty ? ` · ${entry.servingQty} ${entry.servingUnit || ""}` : ""}
                      </Text>
                    </View>
                  </View>
                  {entry.photoUrl && (
                    <Ionicons name="image-outline" size={24} color="#6b7280" />
                  )}
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
