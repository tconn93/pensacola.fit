import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { cn } from "@/lib/utils";

interface SetRowProps {
  setNumber: number;
  previousReps?: number;
  previousWeight?: number;
  onLog: (reps: number, weight?: number) => void;
  onSkip?: () => void;
}

export function SetRow({
  setNumber,
  previousReps,
  previousWeight,
  onLog,
  onSkip,
}: SetRowProps) {
  const [reps, setReps] = useState("");
  const [weight, setWeight] = useState("");
  const [logged, setLogged] = useState(false);

  const handleLog = () => {
    const repsNum = parseInt(reps, 10);
    if (isNaN(repsNum) || repsNum <= 0) return;
    const weightNum = weight ? parseFloat(weight) : undefined;
    onLog(repsNum, weightNum);
    setLogged(true);
  };

  if (logged) {
    return (
      <View className="flex-row items-center justify-between bg-green-50 px-4 py-3 rounded-lg mb-2">
        <Text className="text-base font-semibold text-gray-700">
          Set {setNumber}
        </Text>
        <View className="flex-row items-center space-x-3">
          <Text className="text-base text-gray-600">{reps} reps</Text>
          {weight ? (
            <Text className="text-base text-gray-600">{weight} lbs</Text>
          ) : null}
          <Ionicons name="checkmark-circle" size={24} color="#22c55e" />
        </View>
      </View>
    );
  }

  return (
    <View className="bg-gray-50 rounded-lg p-3 mb-2">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-base font-semibold text-gray-700">
          Set {setNumber}
        </Text>
        {previousReps !== undefined && (
          <Text className="text-xs text-gray-400">
            Last: {previousReps} reps{previousWeight ? ` @ ${previousWeight}lbs` : ""}
          </Text>
        )}
      </View>
      <View className="flex-row space-x-2">
        <View className="flex-1">
          <TextInput
            className="h-12 bg-white border border-gray-200 rounded-lg px-3 text-base text-center"
            placeholder="Reps"
            keyboardType="numeric"
            value={reps}
            onChangeText={setReps}
          />
        </View>
        <View className="flex-1">
          <TextInput
            className="h-12 bg-white border border-gray-200 rounded-lg px-3 text-base text-center"
            placeholder="Weight (lbs)"
            keyboardType="numeric"
            value={weight}
            onChangeText={setWeight}
          />
        </View>
        <TouchableOpacity
          onPress={handleLog}
          className="h-12 w-20 bg-primary rounded-lg items-center justify-center"
        >
          <Text className="text-white font-semibold">Log</Text>
        </TouchableOpacity>
        {onSkip && (
          <TouchableOpacity
            onPress={onSkip}
            className="h-12 w-16 border border-gray-300 rounded-lg items-center justify-center"
          >
            <Text className="text-gray-500 text-sm">Skip</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
