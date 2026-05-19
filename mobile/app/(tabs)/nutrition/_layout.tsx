import { Stack } from "expo-router";
import { useTheme } from "@/lib/theme";

export default function NutritionLayout() {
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
        options={{ title: "Nutrition", headerShown: true }}
      />
      <Stack.Screen
        name="plans"
        options={{ title: "Meal Plans", headerShown: true }}
      />
      <Stack.Screen
        name="log"
        options={{ title: "Log Food", headerShown: true }}
      />
      <Stack.Screen
        name="grocery"
        options={{ title: "Grocery List", headerShown: true }}
      />
      <Stack.Screen
        name="prep-guide"
        options={{ title: "Morning Prep", headerShown: true }}
      />
    </Stack>
  );
}
