import React from "react";
import { View, TouchableOpacity, ViewStyle, StyleProp } from "react-native";
import { cn } from "@/lib/utils";

interface CardProps {
  className?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  children: React.ReactNode;
}

export function Card({ className, style, onPress, children }: CardProps) {
  const content = (
    <View
      className={cn(
        "bg-white rounded-2xl border border-gray-100 p-5",
        className
      )}
      style={style}
    >
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}
