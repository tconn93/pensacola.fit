import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import { cn } from "@/lib/utils";

interface PrepTaskProps {
  description: string;
  timeEstimate?: string;
  prepAdvice?: string;
  completed: boolean;
  index: number;
  onToggle: () => void;
}

export function PrepTask({
  description,
  timeEstimate,
  prepAdvice,
  completed,
  index,
  onToggle,
}: PrepTaskProps) {
  const scale = useSharedValue(1);

  const handleToggle = () => {
    if (!completed) {
      scale.value = withSequence(withSpring(1.15), withSpring(1));
    }
    onToggle();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={animatedStyle}
      className={cn(
        "flex-row items-start rounded-xl p-4 mb-3",
        completed ? "bg-green-50 border border-green-200" : "bg-white border border-gray-200"
      )}
    >
      <TouchableOpacity
        onPress={handleToggle}
        className="mt-0.5 mr-3"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <View
          className={cn(
            "w-7 h-7 rounded-full border-2 items-center justify-center",
            completed ? "bg-green-500 border-green-500" : "border-gray-300"
          )}
        >
          {completed ? (
            <Ionicons name="checkmark" size={18} color="white" />
          ) : (
            <Text className="text-sm text-gray-500 font-semibold">{index + 1}</Text>
          )}
        </View>
      </TouchableOpacity>
      <View className="flex-1">
        <Text
          className={cn(
            "text-base",
            completed ? "text-gray-400 line-through" : "text-gray-800"
          )}
        >
          {description}
        </Text>
        <View className="flex-row items-center mt-1.5 space-x-3">
          {timeEstimate && (
            <View className="flex-row items-center">
              <Ionicons name="timer-outline" size={14} color="#6b7280" />
              <Text className="ml-1 text-xs text-gray-500">{timeEstimate}</Text>
            </View>
          )}
          {prepAdvice && !completed && (
            <View className="flex-1">
              <Text className="text-xs text-blue-600 italic">Tip: {prepAdvice}</Text>
            </View>
          )}
        </View>
      </View>
    </Animated.View>
  );
}
