import React, { useEffect } from "react";
import { View, Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { Card } from "../ui/Card";

interface ComplianceDonutProps {
  value: number; // 0-100 percentage
  label: string;
  color?: string;
  size?: number;
}

export function ComplianceDonut({
  value,
  label,
  color = "#1a73e8",
  size = 120,
}: ComplianceDonutProps) {
  const progress = Math.min(value / 100, 1);
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withTiming(progress, { duration: 1000 });
  }, [progress]);

  const fillStyle = useAnimatedStyle(() => ({
    height: `${animatedProgress.value * 100}%`,
    backgroundColor: color,
  }));

  const borderColor = value >= 100 ? "#22c55e" : value >= 50 ? color : "#e5e7eb";

  return (
    <Card className="items-center">
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 6,
          borderColor,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          backgroundColor: "#f9fafb",
        }}
      >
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
          <Text className="text-2xl font-bold text-gray-800">
            {Math.round(value)}%
          </Text>
        </View>
      </View>
      <Text className="text-sm font-medium text-gray-600 mt-2 text-center">
        {label}
      </Text>
    </Card>
  );
}
