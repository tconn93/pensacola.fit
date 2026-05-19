import { Stack } from "expo-router";
import { QueryProvider } from "@/lib/query-provider";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme";
import { WelcomeGate } from "@/components/welcome/WelcomeGate";
import { usePushNotifications } from "@/lib/notifications";

function PushRegistration() {
  const { token } = useAuth();
  usePushNotifications(token);
  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <WelcomeGate>
          <QueryProvider>
            <PushRegistration />
            <Stack screenOptions={{ headerShown: false }} />
          </QueryProvider>
        </WelcomeGate>
      </ThemeProvider>
    </AuthProvider>
  );
}
