import { Stack } from "expo-router";
import { useTheme } from "@/lib/theme";

export default function WorkoutsLayout() {
  const { branding } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: branding.primaryColor },
        headerTintColor: "#ffffff",
        headerTitleStyle: { fontWeight: "bold" },
        contentStyle: { backgroundColor: "#f9fafb" },
      }}
    >
      <Stack.Screen
        name="index"
        options={{ title: "Workouts", headerShown: true }}
      />
      <Stack.Screen
        name="[id]"
        options={{ title: "Workout Plan", headerShown: true }}
      />
      <Stack.Screen
        name="log/[sessionId]"
        options={{
          title: "Log Workout",
          headerShown: true,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="exercises"
        options={{ title: "Exercise Library", headerShown: true }}
      />
    </Stack>
  );
}
