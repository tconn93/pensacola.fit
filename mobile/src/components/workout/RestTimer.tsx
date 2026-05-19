import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { cn } from "@/lib/utils";

interface RestTimerProps {
  seconds: number;
  onComplete?: () => void;
  onSkip?: () => void;
}

export function RestTimer({ seconds, onComplete, onSkip }: RestTimerProps) {
  const [remaining, setRemaining] = useState(seconds);
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    if (!isRunning || remaining <= 0) return;
    const interval = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          setIsRunning(false);
          onComplete?.();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning, remaining, onComplete]);

  const minutes = Math.floor(remaining / 60);
  const secs = remaining % 60;

  return (
    <View className="bg-white border border-gray-200 rounded-2xl p-6 items-center">
      <Text className="text-sm text-gray-500 mb-2">Rest Time</Text>
      <Text
        className={cn(
          "text-6xl font-bold font-mono mb-4",
          remaining <= 10 ? "text-red-500" : "text-gray-800",
          remaining === 0 && "text-green-500"
        )}
      >
        {String(minutes).padStart(2, "0")}:{String(secs).padStart(2, "0")}
      </Text>
      <View className="flex-row space-x-3">
        {remaining > 0 && (
          <TouchableOpacity
            onPress={() => setIsRunning(!isRunning)}
            className={cn(
              "px-5 py-2 rounded-lg",
              isRunning ? "bg-yellow-500" : "bg-primary"
            )}
          >
            <Text className="text-white font-semibold">
              {isRunning ? "Pause" : "Resume"}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => {
            setRemaining(seconds);
            setIsRunning(true);
          }}
          className="bg-gray-200 px-5 py-2 rounded-lg"
        >
          <Text className="text-gray-700 font-semibold">Reset</Text>
        </TouchableOpacity>
        {onSkip && (
          <TouchableOpacity
            onPress={onSkip}
            className="bg-red-100 px-5 py-2 rounded-lg"
          >
            <Text className="text-red-600 font-semibold">Skip</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
