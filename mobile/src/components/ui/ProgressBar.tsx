import React, { useEffect } from "react";
import { View, Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { cn } from "@/lib/utils";

interface ProgressBarProps {
  progress: number; // 0 to 1
  color?: string;
  backgroundColor?: string;
  height?: number;
  showLabel?: boolean;
  label?: string;
  className?: string;
}

export function ProgressBar({
  progress,
  color = "#1a73e8",
  backgroundColor = "#e5e7eb",
  height = 8,
  showLabel = false,
  label,
  className,
}: ProgressBarProps) {
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withTiming(Math.min(Math.max(progress, 0), 1), {
      duration: 600,
    });
  }, [progress, animatedProgress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${animatedProgress.value * 100}%`,
    backgroundColor: color,
  }));

  return (
    <View className={cn("w-full", className)}>
      {showLabel && (
        <View className="flex-row justify-between mb-1">
          <Text className="text-sm text-gray-600">{label || "Progress"}</Text>
          <Text className="text-sm font-semibold text-gray-800">
            {Math.round(progress * 100)}%
          </Text>
        </View>
      )}
      <View
        className="rounded-full overflow-hidden w-full"
        style={{ height, backgroundColor }}
      >
        <Animated.View className="h-full rounded-full" style={barStyle} />
      </View>
    </View>
  );
}
