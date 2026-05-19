import React from "react";
import { View, Text } from "react-native";
import { cn } from "@/lib/utils";

interface BadgeProps {
  label: string;
  variant?: "default" | "success" | "warning" | "danger" | "info";
  size?: "sm" | "md";
  className?: string;
}

export function Badge({ label, variant = "default", size = "sm", className }: BadgeProps) {
  const variantClasses = {
    default: "bg-gray-100 text-gray-700",
    success: "bg-green-100 text-green-700",
    warning: "bg-yellow-100 text-yellow-700",
    danger: "bg-red-100 text-red-700",
    info: "bg-blue-100 text-blue-700",
  };

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-3 py-1 text-sm",
  };

  return (
    <View className={cn("rounded-full", sizeClasses[size], variantClasses[variant].split(" ")[0], className)}>
      <Text className={cn("font-semibold", variantClasses[variant].split(" ")[1], sizeClasses[size])}>
        {label}
      </Text>
    </View>
  );
}
