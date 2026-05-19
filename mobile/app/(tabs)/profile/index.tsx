import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";
import { apiFetch, ApiError, getApiUrl } from "@/lib/api-client";
import { createVideoRoom, joinVideoCall } from "@/lib/video-calls";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";

interface Integration {
  id: string;
  provider: string;
  providerUserId: string | null;
  isActive: boolean;
  lastSyncAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const PROVIDER_META: Record<string, { label: string; icon: string }> = {
  APPLE_HEALTH: { label: "Apple Health", icon: "fitness-outline" },
  GOOGLE_FIT: { label: "Google Fit", icon: "watch-outline" },
  GARMIN: { label: "Garmin", icon: "watch-outline" },
  FITBIT: { label: "Fitbit", icon: "watch-outline" },
  WITHINGS: { label: "Withings", icon: "pulse-outline" },
  MYFITNESSPAL: { label: "MyFitnessPal", icon: "nutrition-outline" },
  ZAPIER: { label: "Zapier", icon: "flash-outline" },
};

const ALL_PROVIDERS = Object.keys(PROVIDER_META);

export default function ProfileScreen() {
  const router = useRouter();
  const { user, token, logout } = useAuth();
  const { branding } = useTheme();

  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [integrationsLoading, setIntegrationsLoading] = useState(true);
  const [syncingProvider, setSyncingProvider] = useState<string | null>(null);

  const fetchIntegrations = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiFetch<Integration[]>("/api/integrations", token);
      setIntegrations(data);
    } catch {
      // Silently handle — integrations optional
    } finally {
      setIntegrationsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchIntegrations();
  }, [fetchIntegrations]);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  const handleConnect = async (provider: string) => {
    if (!token) return;
    try {
      await apiFetch(`/api/integrations/${provider}/connect`, token, {
        method: "POST",
        body: JSON.stringify({
          accessToken: "mobile-native-token",
          providerUserId: user?.uid ?? "",
        }),
      });
      Alert.alert("Connected", `${PROVIDER_META[provider]?.label ?? provider} connected successfully.`);
      fetchIntegrations();
    } catch (err) {
      const message = err instanceof ApiError ? `Error ${err.status}: ${err.message}` : "Connection failed";
      Alert.alert("Connection Failed", message);
    }
  };

  const handleDisconnect = (provider: string) => {
    Alert.alert(
      "Disconnect",
      `Disconnect ${PROVIDER_META[provider]?.label ?? provider}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: async () => {
            if (!token) return;
            try {
              await apiFetch(`/api/integrations/${provider}`, token, {
                method: "DELETE",
              });
              fetchIntegrations();
            } catch (err) {
              const message = err instanceof ApiError ? err.message : "Disconnect failed";
              Alert.alert("Error", message);
            }
          },
        },
      ]
    );
  };

  const handleSync = async (provider: string) => {
    if (!token) return;
    setSyncingProvider(provider);
    try {
      await apiFetch(`/api/integrations/${provider}/sync`, token, {
        method: "POST",
        body: JSON.stringify({}),
      });
      Alert.alert("Sync Complete", `Health data synced from ${PROVIDER_META[provider]?.label ?? provider}.`);
      fetchIntegrations();
    } catch (err) {
      const message = err instanceof ApiError ? `Error ${err.status}: ${err.message}` : "Sync failed";
      Alert.alert("Sync Failed", message);
    } finally {
      setSyncingProvider(null);
    }
  };

  const handleVideoCall = async () => {
    if (!token) {
      Alert.alert("Error", "You must be signed in to start a video call.");
      return;
    }
    try {
      const roomUrl = await createVideoRoom(token, {
        title: `${user?.displayName ?? "Athlete"}'s Video Call`,
      });
      await joinVideoCall(roomUrl);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to start video call";
      Alert.alert("Video Call Failed", message);
    }
  };

  const [exportLoading, setExportLoading] = useState<string | null>(null);

  const handleExport = async (type: "progress" | "workouts" | "nutrition" | "report") => {
    if (!token) {
      Alert.alert("Error", "You must be signed in to export data.");
      return;
    }
    setExportLoading(type);
    try {
      const apiUrl = getApiUrl();
      let url = "";
      if (type === "report") {
        // Default to current week's Monday
        const d = new Date();
        d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        const weekStart = d.toISOString().slice(0, 10);
        url = `${apiUrl}/api/export/report/pdf?userId=me&weekStart=${weekStart}`;
      } else {
        const from = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const to = new Date().toISOString().slice(0, 10);
        url = `${apiUrl}/api/export/${type}/csv?userId=me&from=${from}&to=${to}`;
      }

      const ext = type === "report" ? "pdf" : "csv";
      const fileUri = FileSystem.cacheDirectory + `export-${type}-${Date.now()}.${ext}`;

      const downloadRes = await FileSystem.downloadAsync(url, fileUri, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (downloadRes.status !== 200) {
        throw new Error(`Download failed with status ${downloadRes.status}`);
      }

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: type === "report" ? "application/pdf" : "text/csv",
          dialogTitle: `Share ${type === "report" ? "Weekly Report" : type.charAt(0).toUpperCase() + type.slice(1) + " Data"}`,
        });
      } else {
        Alert.alert("Downloaded", `File saved to ${fileUri}`);
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Export failed";
      Alert.alert("Export Failed", message);
    } finally {
      setExportLoading(null);
    }
  };

  const formatLastSync = (lastSyncAt: string | null): string => {
    if (!lastSyncAt) return "Never synced";
    const date = new Date(lastSyncAt);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const getIntegrationForProvider = (provider: string): Integration | undefined => {
    return integrations.find((i) => i.provider === provider && i.isActive);
  };

  const menuSections = [
    {
      title: "Account",
      items: [
        {
          icon: "person-outline",
          label: "Personal Info",
          value: user?.email || "",
        },
        {
          icon: "lock-closed-outline",
          label: "Change Password",
          onPress: () => {},
        },
      ],
    },
    {
      title: "Notifications",
      items: [
        {
          icon: "notifications-outline",
          label: "Push Notifications",
          value: "Enabled",
          onPress: () => {},
        },
        {
          icon: "mail-outline",
          label: "Email Notifications",
          value: "Weekly digest",
          onPress: () => {},
        },
      ],
    },
    {
      title: "Video Calls",
      items: [
        {
          icon: "videocam-outline",
          label: "Start Video Call",
          onPress: handleVideoCall,
        },
      ],
    },
    {
      title: "Support",
      items: [
        {
          icon: "help-circle-outline",
          label: "Help Center",
          onPress: () => {},
        },
        {
          icon: "chatbubble-outline",
          label: "Contact Coach",
          onPress: () => {},
        },
        {
          icon: "document-text-outline",
          label: "Privacy Policy",
          onPress: () => {},
        },
        {
          icon: "shield-checkmark-outline",
          label: "Terms of Service",
          onPress: () => {},
        },
      ],
    },
  ];

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Profile Header */}
        <View className="px-5 pt-4">
          <Card className="items-center py-6">
            <View
              className="w-20 h-20 rounded-full items-center justify-center mb-3"
              style={{ backgroundColor: branding.primaryColor + "20" }}
            >
              <Text
                className="text-3xl font-bold"
                style={{ color: branding.primaryColor }}
              >
                {user?.displayName?.charAt(0)?.toUpperCase() ||
                  user?.email?.charAt(0)?.toUpperCase() ||
                  "A"}
              </Text>
            </View>
            <Text className="text-xl font-bold text-gray-900">
              {user?.displayName || "Athlete"}
            </Text>
            <Text className="text-gray-500 mt-1">{user?.email}</Text>
            <View className="mt-3">
              <Badge label={branding.appName} variant="info" />
            </View>
          </Card>
        </View>

        {/* Integrations Section */}
        <View className="px-5 mt-4">
          <Text className="text-sm font-semibold text-gray-500 uppercase mb-2 ml-1">
            Integrations
          </Text>
          <Card>
            {integrationsLoading ? (
              <View className="py-6 items-center">
                <ActivityIndicator color={branding.primaryColor} />
                <Text className="text-gray-400 mt-2 text-sm">Loading integrations...</Text>
              </View>
            ) : (
              ALL_PROVIDERS.map((provider, idx) => {
                const integration = getIntegrationForProvider(provider);
                const meta = PROVIDER_META[provider];
                const isConnected = !!integration;
                const isSyncing = syncingProvider === provider;

                return (
                  <View
                    key={provider}
                    className={`${idx > 0 ? "border-t border-gray-100" : ""}`}
                  >
                    <View className="flex-row items-center justify-between py-3 px-1">
                      <View className="flex-row items-center flex-1">
                        <Ionicons
                          name={meta.icon as any}
                          size={20}
                          color={isConnected ? branding.primaryColor : "#9ca3af"}
                        />
                        <Text className="ml-3 text-base text-gray-800">
                          {meta.label}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-2">
                        {isConnected ? (
                          <>
                            <View className="w-2 h-2 rounded-full bg-green-500" />
                            {isSyncing ? (
                              <ActivityIndicator size="small" color={branding.primaryColor} />
                            ) : (
                              <TouchableOpacity
                                onPress={() => handleSync(provider)}
                                className="px-2 py-1 rounded-full"
                                style={{ backgroundColor: branding.primaryColor + "15" }}
                              >
                                <Ionicons
                                  name="sync-outline"
                                  size={16}
                                  color={branding.primaryColor}
                                />
                              </TouchableOpacity>
                            )}
                            <TouchableOpacity
                              onPress={() => handleDisconnect(provider)}
                              className="px-2 py-1"
                            >
                              <Text className="text-xs text-red-500 font-medium">
                                Disconnect
                              </Text>
                            </TouchableOpacity>
                          </>
                        ) : (
                          <TouchableOpacity
                            onPress={() => handleConnect(provider)}
                            className="px-3 py-1.5 rounded-full"
                            style={{ backgroundColor: branding.primaryColor }}
                          >
                            <Text className="text-xs text-white font-semibold">
                              Connect
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                    {isConnected && integration?.lastSyncAt && (
                      <View className="pb-2 px-1 ml-9">
                        <Text className="text-xs text-gray-400">
                          Last synced: {formatLastSync(integration.lastSyncAt)}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </Card>
        </View>

        {/* Menu Sections */}
        {menuSections.map((section) => (
          <View key={section.title} className="px-5 mt-4">
            <Text className="text-sm font-semibold text-gray-500 uppercase mb-2 ml-1">
              {section.title}
            </Text>
            <Card className="divide-y divide-gray-100">
              {section.items.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={item.onPress}
                  className={`flex-row items-center justify-between py-3 ${
                    idx > 0 ? "border-t border-gray-50" : ""
                  }`}
                >
                  <View className="flex-row items-center flex-1">
                    <Ionicons
                      name={item.icon as any}
                      size={20}
                      color={branding.primaryColor}
                    />
                    <Text className="ml-3 text-base text-gray-800">
                      {item.label}
                    </Text>
                  </View>
                  <View className="flex-row items-center">
                    {item.value && (
                      <Text className="text-sm text-gray-400 mr-2">
                        {item.value}
                      </Text>
                    )}
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#d1d5db"
                    />
                  </View>
                </TouchableOpacity>
              ))}
            </Card>
          </View>
        ))}

        {/* Export My Data */}
        <View className="px-5 mt-4">
          <Text className="text-sm font-semibold text-gray-500 uppercase mb-2 ml-1">
            Export My Data
          </Text>
          <Card>
            <TouchableOpacity
              onPress={() => handleExport("progress")}
              disabled={exportLoading !== null}
              className="flex-row items-center py-3 px-1"
            >
              {exportLoading === "progress" ? (
                <ActivityIndicator size="small" color={branding.primaryColor} style={{ marginRight: 12 }} />
              ) : (
                <Ionicons name="document-text-outline" size={20} color={branding.primaryColor} />
              )}
              <Text className="ml-3 text-base text-gray-800">Export Progress (CSV)</Text>
            </TouchableOpacity>
            <View className="border-t border-gray-100">
              <TouchableOpacity
                onPress={() => handleExport("workouts")}
                disabled={exportLoading !== null}
                className="flex-row items-center py-3 px-1"
              >
                {exportLoading === "workouts" ? (
                  <ActivityIndicator size="small" color={branding.primaryColor} style={{ marginRight: 12 }} />
                ) : (
                  <Ionicons name="barbell-outline" size={20} color={branding.primaryColor} />
                )}
                <Text className="ml-3 text-base text-gray-800">Export Workouts (CSV)</Text>
              </TouchableOpacity>
            </View>
            <View className="border-t border-gray-100">
              <TouchableOpacity
                onPress={() => handleExport("nutrition")}
                disabled={exportLoading !== null}
                className="flex-row items-center py-3 px-1"
              >
                {exportLoading === "nutrition" ? (
                  <ActivityIndicator size="small" color={branding.primaryColor} style={{ marginRight: 12 }} />
                ) : (
                  <Ionicons name="nutrition-outline" size={20} color={branding.primaryColor} />
                )}
                <Text className="ml-3 text-base text-gray-800">Export Nutrition (CSV)</Text>
              </TouchableOpacity>
            </View>
            <View className="border-t border-gray-100">
              <TouchableOpacity
                onPress={() => handleExport("report")}
                disabled={exportLoading !== null}
                className="flex-row items-center py-3 px-1"
              >
                {exportLoading === "report" ? (
                  <ActivityIndicator size="small" color={branding.primaryColor} style={{ marginRight: 12 }} />
                ) : (
                  <Ionicons name="newspaper-outline" size={20} color={branding.primaryColor} />
                )}
                <Text className="ml-3 text-base text-gray-800">Export Weekly Report (PDF)</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </View>

        {/* App Info */}
        <View className="px-5 mt-4">
          <Card className="items-center py-4">
            <Text className="text-base font-bold text-gray-800">
              {branding.appName}
            </Text>
            <Text className="text-sm text-gray-400 mt-1">Version 1.0.0</Text>
            <Text className="text-xs text-gray-400 mt-1">
              Built for {branding.brandingTier === "STUDIO" ? "Studio" : "Pro"}
            </Text>
          </Card>
        </View>

        {/* Logout */}
        <View className="px-5 mt-6">
          <Button onPress={handleLogout} variant="danger" className="w-full">
            Logout
          </Button>
        </View>

        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
}
