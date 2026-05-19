import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Card } from "../ui/Card";

interface ExerciseCardProps {
  name: string;
  sets: number;
  reps: number;
  rest?: number;
  videoUrl?: string;
  onPress?: () => void;
  completed?: boolean;
}

export function ExerciseCard({
  name,
  sets,
  reps,
  rest,
  videoUrl,
  onPress,
  completed,
}: ExerciseCardProps) {
  return (
    <Card onPress={onPress} className={completed ? "border-green-300 bg-green-50" : ""}>
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-900">{name}</Text>
          <View className="flex-row mt-2 space-x-4">
            <View className="flex-row items-center">
              <Ionicons name="repeat-outline" size={16} color="#6b7280" />
              <Text className="ml-1 text-sm text-gray-600">
                {sets} x {reps}
              </Text>
            </View>
            {rest && (
              <View className="flex-row items-center">
                <Ionicons name="timer-outline" size={16} color="#6b7280" />
                <Text className="ml-1 text-sm text-gray-600">{rest}s rest</Text>
              </View>
            )}
          </View>
        </View>
        <View className="flex-row items-center space-x-2">
          {videoUrl && (
            <View className="bg-blue-100 rounded-full p-2">
              <Ionicons name="play-circle-outline" size={20} color="#1a73e8" />
            </View>
          )}
          {completed ? (
            <View className="bg-green-500 rounded-full p-2">
              <Ionicons name="checkmark" size={20} color="white" />
            </View>
          ) : (
            <Ionicons name="chevron-forward" size={20} color="#d1d5db" />
          )}
        </View>
      </View>
    </Card>
  );
}
