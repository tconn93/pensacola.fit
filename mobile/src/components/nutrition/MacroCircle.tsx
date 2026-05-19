import React, { useEffect } from "react";
import { View, Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { cn } from "@/lib/utils";

interface MacroCircleProps {
  value: number;
  target: number;
  label: string;
  color: string;
  unit?: string;
  size?: number;
  className?: string;
}

export function MacroCircle({
  value,
  target,
  label,
  color,
  unit = "g",
  size = 100,
  className,
}: MacroCircleProps) {
  const progress = Math.min(value / target, 1);
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withTiming(progress, { duration: 800 });
  }, [progress]);

  const fillStyle = useAnimatedStyle(() => ({
    height: `${animatedProgress.value * 100}%`,
    backgroundColor: color,
  }));

  const ringColor = value >= target ? color : "#e5e7eb";

  return (
    <View className={cn("items-center", className)} style={{ width: size }}>
      {/* Circular border ring */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 6,
          borderColor: ringColor,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          backgroundColor: "#f9fafb",
        }}
      >
        {/* Animated fill from bottom */}
        <Animated.View
          style={[
            {
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              borderBottomLeftRadius: size / 2,
              borderBottomRightRadius: size / 2,
            },
            fillStyle,
          ]}
        />
        <View className="items-center justify-center z-10">
          <Text className="text-lg font-bold text-gray-800">
            {Math.round(value)}
          </Text>
          <Text className="text-xs text-gray-500">
            / {target}
            {unit}
          </Text>
        </View>
      </View>
      <Text className="text-sm font-medium text-gray-600 mt-2">{label}</Text>
    </View>
  );
}
