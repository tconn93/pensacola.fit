import React from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  ViewStyle,
  StyleProp,
} from "react-native";
import { cn } from "@/lib/utils";

interface ButtonProps {
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function Button({
  onPress,
  disabled,
  loading,
  variant = "primary",
  size = "md",
  className,
  style,
  children,
}: ButtonProps) {
  const base = "items-center justify-center rounded-xl";

  const sizeClasses = {
    sm: "h-10 px-4",
    md: "h-14 px-6",
    lg: "h-16 px-8",
  };

  const variantClasses = {
    primary: "bg-primary",
    secondary: "bg-secondary",
    outline: "border-2 border-primary bg-transparent",
    ghost: "bg-transparent",
    danger: "bg-red-500",
  };

  const textVariantClasses = {
    primary: "text-white",
    secondary: "text-white",
    outline: "text-primary",
    ghost: "text-primary",
    danger: "text-white",
  };

  const textSizeClasses = {
    sm: "text-sm",
    md: "text-lg",
    lg: "text-xl",
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      className={cn(
        base,
        sizeClasses[size],
        variantClasses[variant],
        (disabled || loading) && "opacity-50",
        className
      )}
      style={style}
    >
      {loading ? (
        <ActivityIndicator color={variant === "outline" || variant === "ghost" ? "#1a73e8" : "#ffffff"} />
      ) : typeof children === "string" ? (
        <Text
          className={cn(
            "font-semibold",
            textVariantClasses[variant],
            textSizeClasses[size]
          )}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </TouchableOpacity>
  );
}
