import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";

interface MealCardProps {
  mealType: string;
  name: string;
  calories: number;
  macros: { protein: number; carbs: number; fat: number };
  ingredients?: string[];
  instructions?: string;
  onPress?: () => void;
  completed?: boolean;
}

export function MealCard({
  mealType,
  name,
  calories,
  macros,
  ingredients,
  instructions,
  onPress,
  completed,
}: MealCardProps) {
  const typeColors: Record<string, string> = {
    breakfast: "bg-yellow-100 text-yellow-700",
    lunch: "bg-green-100 text-green-700",
    dinner: "bg-purple-100 text-purple-700",
    snack: "bg-orange-100 text-orange-700",
  };

  return (
    <Card onPress={onPress} className={completed ? "opacity-60" : ""}>
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <View className="flex-row items-center space-x-2 mb-1">
            <Badge
              label={mealType}
              className={typeColors[mealType.toLowerCase()] || typeColors.snack}
            />
            {completed && (
              <Ionicons name="checkmark-circle" size={20} color="#22c55e" />
            )}
          </View>
          <Text className="text-lg font-bold text-gray-900">{name}</Text>
          <View className="flex-row items-center mt-2 space-x-4">
            <View className="flex-row items-center">
              <Ionicons name="flame-outline" size={14} color="#f59e0b" />
              <Text className="ml-1 text-sm text-gray-600">{calories} cal</Text>
            </View>
            <Text className="text-sm text-gray-400">|</Text>
            <Text className="text-sm text-gray-600">
              P: {macros.protein}g C: {macros.carbs}g F: {macros.fat}g
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#d1d5db" />
      </View>
    </Card>
  );
}
