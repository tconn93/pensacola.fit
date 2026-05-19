import React from "react";
import { View, Text } from "react-native";
import { Card } from "../ui/Card";
import { ProgressBar } from "../ui/ProgressBar";

interface MeasurementGraphProps {
  data: { date: string; value: number }[];
  label: string;
  unit: string;
  color?: string;
  goal?: number;
}

export function MeasurementGraph({
  data,
  label,
  unit,
  color = "#1a73e8",
  goal,
}: MeasurementGraphProps) {
  if (data.length < 2) {
    return (
      <Card>
        <Text className="text-base font-semibold text-gray-800 mb-2">{label}</Text>
        <Text className="text-gray-500">Not enough data yet</Text>
      </Card>
    );
  }

  const values = data.map((d) => d.value);
  const latest = values[values.length - 1];
  const previous = values[values.length - 2];
  const trend = latest - previous;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  return (
    <Card>
      <Text className="text-base font-semibold text-gray-800 mb-2">{label}</Text>

      {/* Sparkline-style bars */}
      <View className="flex-row items-end justify-between h-24 mb-3">
        {values.slice(-12).map((v, idx) => {
          const barHeight = ((v - min) / range) * 100;
          const isLatest = idx === values.slice(-12).length - 1;
          return (
            <View key={idx} className="flex-1 items-center mx-px">
              <View
                style={{
                  height: `${Math.max(barHeight, 5)}%`,
                  width: "80%",
                  backgroundColor: isLatest ? color : `${color}50`,
                  borderTopLeftRadius: 2,
                  borderTopRightRadius: 2,
                }}
              />
            </View>
          );
        })}
      </View>

      {/* Trend + Stats */}
      <View className="flex-row justify-between items-end">
        <View>
          <Text className="text-xs text-gray-500">Latest</Text>
          <Text className="text-xl font-bold text-gray-900">
            {latest}
            <Text className="text-sm font-normal text-gray-500">{unit}</Text>
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-xs text-gray-500">Change</Text>
          <Text
            className={`text-lg font-bold ${
              trend < 0 ? "text-green-600" : trend > 0 ? "text-red-500" : "text-gray-500"
            }`}
          >
            {trend > 0 ? "+" : ""}
            {trend.toFixed(1)}
            {unit}
          </Text>
        </View>
      </View>

      {goal !== undefined && (
        <View className="mt-2">
          <ProgressBar
            progress={Math.min(latest / goal, 1)}
            color="#22c55e"
            height={4}
            showLabel
            label={`Goal progress: ${Math.round((latest / goal) * 100)}%`}
          />
        </View>
      )}
    </Card>
  );
}
