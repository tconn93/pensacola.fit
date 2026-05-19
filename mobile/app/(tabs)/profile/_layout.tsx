import { Stack } from "expo-router";
import { useTheme } from "@/lib/theme";

export default function ProfileLayout() {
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
        options={{ title: "Profile", headerShown: true }}
      />
    </Stack>
  );
}
