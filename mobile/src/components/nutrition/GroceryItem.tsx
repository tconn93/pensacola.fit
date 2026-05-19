import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import { cn } from "@/lib/utils";

interface GroceryItemProps {
  name: string;
  quantity: string;
  unit: string;
  category: string;
  purchased: boolean;
  healthySwap?: string;
  onToggle: () => void;
}

export function GroceryItem({
  name,
  quantity,
  unit,
  category,
  purchased,
  healthySwap,
  onToggle,
}: GroceryItemProps) {
  const opacity = useSharedValue(purchased ? 0.4 : 1);
  const scale = useSharedValue(1);

  const handleToggle = () => {
    if (!purchased) {
      scale.value = withSpring(1.1, {}, () => {
        scale.value = withSpring(1);
      });
    }
    opacity.value = withTiming(purchased ? 1 : 0.4);
    onToggle();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const categoryColors: Record<string, string> = {
    Produce: "bg-green-50 border-green-200",
    Proteins: "bg-red-50 border-red-200",
    "Dairy & Eggs": "bg-blue-50 border-blue-200",
    Pantry: "bg-yellow-50 border-yellow-200",
    Frozen: "bg-cyan-50 border-cyan-200",
    "Herbs & Spices": "bg-purple-50 border-purple-200",
  };

  return (
    <Animated.View
      style={animatedStyle}
      className={cn(
        "flex-row items-center border rounded-xl p-3 mb-2",
        categoryColors[category] || "bg-gray-50 border-gray-200"
      )}
    >
      <TouchableOpacity
        onPress={handleToggle}
        className="mr-3"
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <View
          className={cn(
            "w-6 h-6 rounded border-2 items-center justify-center",
            purchased ? "bg-primary border-primary" : "border-gray-300"
          )}
        >
          {purchased && <Ionicons name="checkmark" size={16} color="white" />}
        </View>
      </TouchableOpacity>
      <View className="flex-1">
        <Text
          className={cn(
            "text-base font-semibold",
            purchased ? "text-gray-400 line-through" : "text-gray-800"
          )}
        >
          {name}
        </Text>
        <Text className="text-sm text-gray-500">
          {quantity} {unit}
        </Text>
        {healthySwap && !purchased && (
          <View className="flex-row items-center mt-1">
            <Ionicons name="bulb-outline" size={12} color="#f59e0b" />
            <Text className="ml-1 text-xs text-amber-600">{healthySwap}</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}
