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
import {
  useTodayMeals,
  useDailyNutritionLog,
  useFoodEntries,
  useCurrentFast,
  netCarbs,
} from "@/lib/use-nutrition";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { MacroCircle } from "@/components/nutrition/MacroCircle";
import { MealCard } from "@/components/nutrition/MealCard";

const MEAL_CATEGORIES = [
  { key: "breakfast", label: "Breakfast", icon: "sunny-outline", color: "#f59e0b" },
  { key: "lunch", label: "Lunch", icon: "restaurant-outline", color: "#3b82f6" },
  { key: "dinner", label: "Dinner", icon: "moon-outline", color: "#8b5cf6" },
  { key: "snack", label: "Snacks", icon: "nutrition-outline", color: "#10b981" },
] as const;

function groupByMealCategory(entries: any[]) {
  const groups: Record<string, any[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: [],
  };
  for (const entry of entries) {
    const cat = entry.mealType || "snack";
    if (groups[cat]) groups[cat].push(entry);
    else groups.snack.push(entry);
  }
  return groups;
}

function categoryTotals(entries: any[]) {
  if (entries.length === 0) return null;
  return entries.reduce(
    (acc, e) => {
      acc.calories += e.calories || 0;
      if (e.macros) {
        acc.protein += e.macros.protein || e.macros.proteinG || 0;
        acc.carbs += e.macros.carbs || e.macros.carbsG || 0;
        acc.fat += e.macros.fat || e.macros.fatG || 0;
      }
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export default function NutritionDashboard() {
  const router = useRouter();
  const { branding } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date().toISOString().split("T")[0];
  const todayMeals = useTodayMeals();
  const dailyLog = useDailyNutritionLog(today);
  const foodEntries = useFoodEntries(today);
  const currentFast = useCurrentFast();

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      todayMeals.refetch(),
      dailyLog.refetch(),
      foodEntries.refetch(),
      currentFast.refetch(),
    ]);
    setRefreshing(false);
  };

  const log = dailyLog.data?.log;
  const entries = foodEntries.data?.entries || [];

  const totalCal = log?.totalCalories || entries.reduce((sum, e) => sum + (e.calories || 0), 0);
  const targetCal = log?.targetCalories || 2200;
  const targetMacros = log?.targetMacros || { protein: 180, carbs: 220, fat: 65 };
  const totalMacros = log?.totalMacros || {
    protein: entries.reduce((s, e) => s + (e.macros?.protein || e.macros?.proteinG || 0), 0),
    carbs: entries.reduce((s, e) => s + (e.macros?.carbs || e.macros?.carbsG || 0), 0),
    fat: entries.reduce((s, e) => s + (e.macros?.fat || e.macros?.fatG || 0), 0),
  };

  // Micronutrient totals
  const totalFiber = log?.totalFiber_g ||
    entries.reduce((s, e) => s + (e.fiber_g || (e.macros?.fiber || e.macros?.fiberG || 0)), 0);
  const totalSugar = log?.totalSugar_g ||
    entries.reduce((s, e) => s + (e.sugar_g || (e.macros?.sugar || e.macros?.sugarG || 0)), 0);
  const totalSodium = log?.totalSodium_mg ||
    entries.reduce((s, e) => s + (e.sodium_mg || 0), 0);

  // Fiber target: 25g, Sugar target: 50g (WHO), Sodium target: 2300mg
  const fiberTarget = 25;
  const sugarTarget = 50;
  const sodiumTarget = 2300;

  const grouped = groupByMealCategory(entries);
  const fasting = currentFast.data;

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
        {/* Calorie Summary */}
        <View className="px-5 pt-4">
          <Card>
            <Text className="text-lg font-bold text-gray-800 mb-3">Daily Calories</Text>
            <View className="flex-row items-end justify-between mb-3">
              <Text className="text-4xl font-bold text-gray-900">
                {Math.round(totalCal)}
              </Text>
              <Text className="text-gray-500 text-lg mb-1">/ {targetCal} cal</Text>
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
          {/* Net Carbs */}
          <View className="flex-row justify-center mt-3">
            <Text className="text-sm text-gray-500">
              Net Carbs:{" "}
              <Text className="font-semibold text-gray-700">
                {netCarbs(totalMacros.carbs, totalFiber).toFixed(1)}g
              </Text>{" "}
              (Total: {totalMacros.carbs.toFixed(0)}g - Fiber: {totalFiber.toFixed(0)}g)
            </Text>
          </View>
        </View>

        {/* Micronutrients */}
        <View className="px-5 mt-4">
          <Text className="text-lg font-bold text-gray-800 mb-3">Micronutrients</Text>
          <Card>
            <View className="mb-3">
              <View className="flex-row justify-between mb-1">
                <Text className="text-sm font-medium text-gray-600">Fiber</Text>
                <Text className="text-sm text-gray-500">
                  {totalFiber.toFixed(0)}g / {fiberTarget}g
                </Text>
              </View>
              <ProgressBar
                progress={Math.min(totalFiber / fiberTarget, 1)}
                color="#10b981"
                height={8}
              />
            </View>
            <View className="mb-3">
              <View className="flex-row justify-between mb-1">
                <Text className="text-sm font-medium text-gray-600">Sugar</Text>
                <Text className="text-sm text-gray-500">
                  {totalSugar.toFixed(0)}g / {sugarTarget}g
                </Text>
              </View>
              <ProgressBar
                progress={Math.min(totalSugar / sugarTarget, 1)}
                color={totalSugar > sugarTarget ? "#ef4444" : "#f59e0b"}
                height={8}
              />
            </View>
            <View>
              <View className="flex-row justify-between mb-1">
                <Text className="text-sm font-medium text-gray-600">Sodium</Text>
                <Text className="text-sm text-gray-500">
                  {totalSodium.toFixed(0)}mg / {sodiumTarget}mg
                </Text>
              </View>
              <ProgressBar
                progress={Math.min(totalSodium / sodiumTarget, 1)}
                color={totalSodium > sodiumTarget ? "#ef4444" : "#3b82f6"}
                height={8}
              />
            </View>
          </Card>
        </View>

        {/* Fasting Timer Card */}
        {fasting?.active && (
          <View className="px-5 mt-4">
            <TouchableOpacity onPress={() => router.push("/(tabs)/nutrition/fasting")}>
              <Card className="bg-gradient-to-r from-purple-50 to-blue-50">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-purple-700 uppercase">
                      Intermittent Fasting
                    </Text>
                    <Text className="text-2xl font-bold text-gray-800 mt-1">
                      {fasting.elapsedHours?.toFixed(1)}h elapsed
                    </Text>
                    <Text className="text-sm text-gray-500 mt-0.5">
                      {fasting.remainingHours?.toFixed(1)}h remaining · {fasting.targetHours}h target
                    </Text>
                    <View className="mt-2">
                      <ProgressBar
                        progress={(fasting.percentComplete || 0) / 100}
                        color="#7c3aed"
                        height={6}
                      />
                    </View>
                  </View>
                  <View className="ml-4 bg-purple-100 rounded-full p-3">
                    <Ionicons name="timer-outline" size={32} color="#7c3aed" />
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          </View>
        )}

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
              <Text className="text-sm font-semibold text-gray-700 mt-2">Grocery</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/nutrition/fasting")}
              className="flex-1 bg-white border border-gray-200 rounded-xl p-4 items-center"
            >
              <Ionicons name="timer-outline" size={28} color="#7c3aed" />
              <Text className="text-sm font-semibold text-gray-700 mt-2">Fasting</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Today's Meals (Meal Plan) */}
        <View className="px-5 mt-5">
          <Text className="text-lg font-bold text-gray-800 mb-3">Today's Meals</Text>
          {todayMeals.isLoading ? (
            <Card className="items-center py-4">
              <ActivityIndicator size="small" color={branding.primaryColor} />
            </Card>
          ) : todayMeals.data?.meals?.length ? (
            todayMeals.data.meals.map((meal, idx) => (
              <MealCard
                key={idx}
                mealType={
                  idx === 0 ? "Breakfast" : idx === 1 ? "Lunch" : idx === 2 ? "Dinner" : "Snack"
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

        {/* Today's Log - Grouped by Meal Category */}
        {entries.length > 0 && (
          <View className="px-5 mt-5">
            <Text className="text-lg font-bold text-gray-800 mb-3">Today's Log</Text>
            {MEAL_CATEGORIES.map((cat) => {
              const catEntries = grouped[cat.key] || [];
              const totals = categoryTotals(catEntries);
              return (
                <View key={cat.key} className="mb-4">
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center">
                      <Ionicons name={cat.icon as any} size={18} color={cat.color} />
                      <Text className="text-sm font-bold text-gray-700 ml-2">{cat.label}</Text>
                      {catEntries.length > 0 && (
                        <Badge
                          label={String(catEntries.length)}
                          variant="info"
                          size="sm"
                        />
                      )}
                    </View>
                    {totals && (
                      <Text className="text-xs text-gray-500">
                        {Math.round(totals.calories)} cal · P:{Math.round(totals.protein)} C:{Math.round(totals.carbs)} F:{Math.round(totals.fat)}
                      </Text>
                    )}
                  </View>
                  {catEntries.length > 0 ? (
                    catEntries.map((entry) => (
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
                                {entry.servingQty
                                  ? ` · ${entry.servingQty} ${entry.servingUnit || ""}`
                                  : ""}
                              </Text>
                            </View>
                          </View>
                          {entry.photoUrl && (
                            <Ionicons name="image-outline" size={24} color="#6b7280" />
                          )}
                        </View>
                      </Card>
                    ))
                  ) : (
                    <Text className="text-xs text-gray-400 ml-6 mb-2">No entries</Text>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
