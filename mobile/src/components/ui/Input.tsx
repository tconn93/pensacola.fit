import React from "react";
import { View, Text, TextInput, TextInputProps } from "react-native";
import { cn } from "@/lib/utils";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerClassName?: string;
}

export function Input({
  label,
  error,
  className,
  containerClassName,
  ...props
}: InputProps) {
  return (
    <View className={cn("mb-4", containerClassName)}>
      {label && (
        <Text className="text-sm font-medium text-gray-700 mb-1 ml-1">
          {label}
        </Text>
      )}
      <TextInput
        className={cn(
          "h-14 px-4 border-2 rounded-xl text-lg bg-white",
          error ? "border-red-500" : "border-gray-200",
          className
        )}
        placeholderTextColor="#9ca3af"
        {...props}
      />
      {error && (
        <Text className="text-red-500 text-sm mt-1 ml-1">{error}</Text>
      )}
    </View>
  );
}
