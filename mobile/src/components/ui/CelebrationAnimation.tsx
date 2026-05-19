import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  withSpring,
  Easing,
  runOnJS,
} from "react-native-reanimated";

const PARTY_EMOJIS = ["🎉", "🔥", "💪", "⭐", "🏆", "✨"];

interface CelebrationAnimationProps {
  visible: boolean;
  message?: string;
  subMessage?: string;
  onComplete?: () => void;
}

function Particle({ emoji, index }: { emoji: string; index: number }) {
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(0);

  useEffect(() => {
    const duration = 1200;
    translateY.value = withTiming(-200 - Math.random() * 100, {
      duration,
      easing: Easing.out(Easing.quad),
    });
    translateX.value = withTiming(
      (Math.random() - 0.5) * 200,
      { duration, easing: Easing.out(Easing.quad) }
    );
    opacity.value = withDelay(duration * 0.6, withTiming(0, { duration: duration * 0.4 }));
    scale.value = withSequence(
      withSpring(1.5, { duration: 200 }),
      withTiming(0.8, { duration: duration - 200 })
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.Text style={[styles.particle, style]}>{emoji}</Animated.Text>
  );
}

export function CelebrationAnimation({
  visible,
  message = "Great job!",
  subMessage,
  onComplete,
}: CelebrationAnimationProps) {
  const containerOpacity = useSharedValue(0);
  const messageScale = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      containerOpacity.value = withTiming(1, { duration: 300 });
      messageScale.value = withDelay(400, withSpring(1, { damping: 8, stiffness: 100 }));
    } else {
      containerOpacity.value = 0;
      messageScale.value = 0;
    }
  }, [visible]);

  useEffect(() => {
    if (visible && onComplete) {
      const timer = setTimeout(onComplete, 2500);
      return () => clearTimeout(timer);
    }
  }, [visible, onComplete]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const messageStyle = useAnimatedStyle(() => ({
    transform: [{ scale: messageScale.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, containerStyle]}>
      <View style={styles.particlesContainer}>
        {PARTY_EMOJIS.map((emoji, i) => (
          <Particle key={i} emoji={emoji} index={i} />
        ))}
      </View>
      <Animated.View style={[styles.messageBox, messageStyle]}>
        <Text style={styles.message}>{message}</Text>
        {subMessage && <Text style={styles.subMessage}>{subMessage}</Text>}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 100,
  },
  particlesContainer: {
    position: "absolute",
    top: "40%",
    left: "50%",
  },
  particle: {
    position: "absolute",
    fontSize: 32,
  },
  messageBox: {
    backgroundColor: "white",
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
  message: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1f2937",
    textAlign: "center",
  },
  subMessage: {
    fontSize: 16,
    color: "#6b7280",
    marginTop: 8,
    textAlign: "center",
  },
});
