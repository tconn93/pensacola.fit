import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { cn } from "@/lib/utils";

interface TimerProps {
  initialSeconds: number;
  onComplete?: () => void;
  className?: string;
  autoStart?: boolean;
}

export interface TimerRef {
  start: () => void;
  pause: () => void;
  reset: () => void;
}

export const Timer = forwardRef<TimerRef, TimerProps>(
  ({ initialSeconds, onComplete, className, autoStart = false }, ref) => {
    const [seconds, setSeconds] = useState(initialSeconds);
    const [isRunning, setIsRunning] = useState(autoStart);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useImperativeHandle(ref, () => ({
      start: () => setIsRunning(true),
      pause: () => setIsRunning(false),
      reset: () => {
        setIsRunning(false);
        setSeconds(initialSeconds);
      },
    }));

    useEffect(() => {
      if (isRunning && seconds > 0) {
        intervalRef.current = setInterval(() => {
          setSeconds((s) => {
            if (s <= 1) {
              setIsRunning(false);
              onComplete?.();
              return 0;
            }
            return s - 1;
          });
        }, 1000);
      }
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }, [isRunning, seconds > 0]); // eslint-disable-line react-hooks/exhaustive-deps

    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return (
      <View className={cn("items-center", className)}>
        <Text
          className={cn(
            "text-5xl font-bold font-mono",
            seconds <= 10 ? "text-red-500" : "text-gray-800",
            seconds === 0 && "text-green-500"
          )}
        >
          {String(minutes).padStart(2, "0")}:{String(secs).padStart(2, "0")}
        </Text>
        <View className="flex-row mt-3 space-x-3">
          {!isRunning ? (
            <TouchableOpacity
              onPress={() => setIsRunning(true)}
              className="bg-primary px-5 py-2 rounded-lg"
            >
              <Text className="text-white font-semibold">
                {seconds === initialSeconds ? "Start" : "Resume"}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => setIsRunning(false)}
              className="bg-yellow-500 px-5 py-2 rounded-lg"
            >
              <Text className="text-white font-semibold">Pause</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => {
              setIsRunning(false);
              setSeconds(initialSeconds);
            }}
            className="bg-gray-200 px-5 py-2 rounded-lg"
          >
            <Text className="text-gray-700 font-semibold">Reset</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
);

Timer.displayName = "Timer";
