import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";
import {
  useProgress,
  useAddProgress,
  useWeeklyReports,
  useCheckIns,
  useSubmitCheckIn,
  useBadges,
  useCheckinStatus,
} from "@/lib/use-progress";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ComplianceDonut } from "@/components/progress/ComplianceDonut";
import { PhotoComparison } from "@/components/progress/PhotoComparison";

export default function ProgressDashboard() {
  const { branding } = useTheme();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);

  const progress = useProgress();
  const addProgress = useAddProgress();
  const reports = useWeeklyReports();
  const checkIns = useCheckIns();
  const submitCheckIn = useSubmitCheckIn();
  const badges = useBadges(user?.uid || null);
  const checkinStatus = useCheckinStatus();

  const [weight, setWeight] = useState("");
  const [bodyFat, setBodyFat] = useState("");
  const [checkInData, setCheckInData] = useState({
    overallFeeling: "",
    energyLevel: "",
    sleepQuality: "",
    stressLevel: "",
    wins: "",
    struggles: "",
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([progress.refetch(), reports.refetch(), checkIns.refetch(), checkinStatus.refetch()]);
    setRefreshing(false);
  };

  const entries = progress.data?.entries || [];
  const latestEntry = entries[0];
  const latestReport = reports.data?.reports?.[0];

  // Simple weight trend calculation
  const weightTrend = useMemo(() => {
    const weights = entries.filter((e) => e.weight).slice(0, 5);
    if (weights.length < 2) return null;
    const first = weights[weights.length - 1].weight!;
    const last = weights[0].weight!;
    return last - first;
  }, [entries]);

  const handleAddProgress = async () => {
    if (!weight && !bodyFat) {
      Alert.alert("Error", "Enter at least weight or body fat");
      return;
    }
    try {
      await addProgress.mutateAsync({
        weight: weight ? parseFloat(weight) : undefined,
        bodyFat: bodyFat ? parseFloat(bodyFat) : undefined,
      });
      setWeight("");
      setBodyFat("");
    } catch {
      Alert.alert("Error", "Failed to save");
    }
  };

  const handleSubmitCheckIn = async () => {
    try {
      await submitCheckIn.mutateAsync({
        overallFeeling: parseInt(checkInData.overallFeeling) || undefined,
        energyLevel: parseInt(checkInData.energyLevel) || undefined,
        sleepQuality: parseInt(checkInData.sleepQuality) || undefined,
        stressLevel: parseInt(checkInData.stressLevel) || undefined,
        wins: checkInData.wins || undefined,
        struggles: checkInData.struggles || undefined,
      });
      setShowCheckIn(false);
      setCheckInData({ overallFeeling: "", energyLevel: "", sleepQuality: "", stressLevel: "", wins: "", struggles: "" });
    } catch {
      Alert.alert("Error", "Failed to submit check-in");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={branding.primaryColor} />
        }
      >
        {/* Quick Stats */}
        <View className="px-5 pt-4 flex-row space-x-3">
          <Card className="flex-1 items-center">
            <Text className="text-sm text-gray-500">Weight</Text>
            <Text className="text-3xl font-bold text-gray-900 mt-1">
              {latestEntry?.weight ? `${latestEntry.weight}` : "--"}
            </Text>
            <Text className="text-xs text-gray-400">kg</Text>
            {weightTrend !== null && (
              <View className="flex-row items-center mt-1">
                <Ionicons
                  name={weightTrend <= 0 ? "trending-down" : "trending-up"}
                  size={14}
                  color={weightTrend <= 0 ? "#22c55e" : "#ef4444"}
                />
                <Text
                  className={`text-xs font-semibold ${
                    weightTrend <= 0 ? "text-green-600" : "text-red-500"
                  }`}
                >
                  {Math.abs(weightTrend).toFixed(1)} kg
                </Text>
              </View>
            )}
          </Card>
          <Card className="flex-1 items-center">
            <Text className="text-sm text-gray-500">Body Fat</Text>
            <Text className="text-3xl font-bold text-gray-900 mt-1">
              {latestEntry?.bodyFat ? `${latestEntry.bodyFat}%` : "--"}
            </Text>
            <Text className="text-xs text-gray-400">percent</Text>
          </Card>
          <Card className="flex-1 items-center">
            <Text className="text-sm text-gray-500">Compliance</Text>
            <Text className="text-3xl font-bold text-gray-900 mt-1">
              {latestReport?.complianceRate ? `${Math.round(latestReport.complianceRate)}%` : "--"}
            </Text>
            <Text className="text-xs text-gray-400">this week</Text>
          </Card>
        </View>

        {/* Check-In Streak & Status */}
        <View className="px-5 mt-3 flex-row space-x-3">
          <Card className="flex-1 items-center">
            <Text className="text-sm text-gray-500">Check-In Streak</Text>
            <Text className="text-3xl font-bold text-gray-900 mt-1">
              {checkinStatus.data?.streak ?? "--"}
            </Text>
            <Text className="text-xs text-gray-400">
              {checkinStatus.data?.streak === 1
                ? "week"
                : "weeks"}
            </Text>
          </Card>
          <Card className="flex-1 items-center">
            <Text className="text-sm text-gray-500">Next Check-In</Text>
            <Text className="text-base font-bold text-gray-900 mt-2">
              {checkinStatus.data?.nextCheckinDue
                ? new Date(
                    checkinStatus.data.nextCheckinDue
                  ).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : "--"}
            </Text>
            <Text className="text-xs text-gray-400">due date</Text>
          </Card>
        </View>

        {/* Overdue Nudge Banner */}
        {checkinStatus.data?.isOverdue && (
          <View className="px-5 mt-3">
            <View className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex-row items-center">
              <Ionicons name="warning" size={20} color="#d97706" />
              <Text className="ml-2 text-sm font-medium text-amber-800 flex-1">
                Your coach is waiting for your check-in!
              </Text>
            </View>
          </View>
        )}

        {/* Log Weight */}
        <View className="px-5 mt-4">
          <Card>
            <Text className="text-base font-bold text-gray-800 mb-3">
              Log Today
            </Text>
            <View className="flex-row space-x-3">
              <View className="flex-1">
                <Input
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="Weight (kg)"
                  keyboardType="numeric"
                />
              </View>
              <View className="flex-1">
                <Input
                  value={bodyFat}
                  onChangeText={setBodyFat}
                  placeholder="Body Fat %"
                  keyboardType="numeric"
                />
              </View>
              <TouchableOpacity
                onPress={handleAddProgress}
                disabled={addProgress.isPending}
                className="h-14 w-14 bg-primary rounded-xl items-center justify-center self-start"
              >
                {addProgress.isPending ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Ionicons name="add" size={24} color="white" />
                )}
              </TouchableOpacity>
            </View>
          </Card>
        </View>

        {/* Assessments */}
        <View className="px-5 mt-4">
          <Link href="/(tabs)/progress/assessments" asChild>
            <TouchableOpacity>
              <Card className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 rounded-full bg-primary/10 items-center justify-center">
                    <Ionicons name="clipboard-outline" size={20} color={branding.primaryColor} />
                  </View>
                  <View>
                    <Text className="text-base font-semibold text-gray-800">
                      Assessments & Questionnaires
                    </Text>
                    <Text className="text-sm text-gray-500">
                      Fill out intake forms from your coach
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
              </Card>
            </TouchableOpacity>
          </Link>
        </View>

        {/* Compliance Chart */}
        {latestReport && (
          <View className="px-5 mt-4">
            <ComplianceDonut
              value={latestReport.complianceRate || 0}
              label="Weekly Compliance"
              color={branding.primaryColor}
            />
          </View>
        )}

        {/* Progress Photos */}
        <View className="px-5 mt-4">
          <PhotoComparison
            beforePhoto={entries[entries.length - 1]?.photos?.[0]}
            afterPhoto={entries[0]?.photos?.[0]}
            beforeDate={
              entries[entries.length - 1]
                ? new Date(entries[entries.length - 1].date).toLocaleDateString()
                : undefined
            }
            afterDate={
              entries[0]
                ? new Date(entries[0].date).toLocaleDateString()
                : undefined
            }
          />
        </View>

        {/* Weekly Check-In */}
        <View className="px-5 mt-4">
          <Card>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-base font-bold text-gray-800">
                Weekly Check-In
              </Text>
              <Badge
                label={
                  checkIns.data?.checkIns?.some((c) => {
                    const weekStart = new Date();
                    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
                    return c.weekStart === weekStart.toISOString().split("T")[0];
                  })
                    ? "Submitted"
                    : "Pending"
                }
                variant={
                  checkIns.data?.checkIns?.length ? "success" : "warning"
                }
              />
            </View>
            {!showCheckIn ? (
              <Button
                onPress={() => setShowCheckIn(true)}
                variant="outline"
                size="sm"
              >
                Start Check-In
              </Button>
            ) : (
              <View>
                <Text className="text-sm font-medium text-gray-600 mb-2">
                  How are you feeling? (1-10)
                </Text>
                <View className="flex-row flex-wrap gap-2 mb-4">
                  {[
                    { key: "overallFeeling", label: "Overall" },
                    { key: "energyLevel", label: "Energy" },
                    { key: "sleepQuality", label: "Sleep" },
                    { key: "stressLevel", label: "Stress" },
                  ].map(({ key, label }) => (
                    <View key={key} className="flex-1 min-w-[45%]">
                      <Input
                        value={(checkInData as any)[key]}
                        onChangeText={(val) =>
                          setCheckInData((prev) => ({ ...prev, [key]: val }))
                        }
                        placeholder={label}
                        keyboardType="numeric"
                      />
                    </View>
                  ))}
                </View>
                <Input
                  value={checkInData.wins}
                  onChangeText={(val) => setCheckInData((prev) => ({ ...prev, wins: val }))}
                  placeholder="What went well this week?"
                  multiline
                  className="min-h-[80px]"
                />
                <Input
                  value={checkInData.struggles}
                  onChangeText={(val) => setCheckInData((prev) => ({ ...prev, struggles: val }))}
                  placeholder="Any challenges?"
                  multiline
                  className="min-h-[80px]"
                />
                <View className="flex-row space-x-2 mt-2">
                  <TouchableOpacity
                    onPress={() => setShowCheckIn(false)}
                    className="flex-1 border border-gray-300 rounded-xl py-3 items-center"
                  >
                    <Text className="text-gray-600 font-semibold">Cancel</Text>
                  </TouchableOpacity>
                  <Button
                    onPress={handleSubmitCheckIn}
                    loading={submitCheckIn.isPending}
                    className="flex-1"
                  >
                    Submit
                  </Button>
                </View>
              </View>
            )}
          </Card>
        </View>

        {/* Recent Activity */}
        {entries.length > 0 && (
          <View className="px-5 mt-4">
            <Text className="text-lg font-bold text-gray-800 mb-3">
              Recent Logs
            </Text>
            {entries.slice(0, 5).map((entry) => (
              <Card key={entry.id} className="mb-2">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-base font-semibold text-gray-800">
                      {new Date(entry.date).toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}
                    </Text>
                    <Text className="text-sm text-gray-500">
                      {entry.weight ? `${entry.weight} kg` : ""}
                      {entry.weight && entry.bodyFat ? " · " : ""}
                      {entry.bodyFat ? `${entry.bodyFat}% BF` : ""}
                      {!entry.weight && !entry.bodyFat ? "Measurements only" : ""}
                    </Text>
                  </View>
                  {entry.photos.length > 0 && (
                    <Ionicons name="images-outline" size={20} color="#6b7280" />
                  )}
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* Milestone Badges */}
        <View className="px-5 mt-4">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            Achievements
          </Text>
          {badges.isLoading ? (
            <ActivityIndicator size="small" color={branding.primaryColor} />
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {/* Custom gym-branded badges first */}
              {(branding.customBadges || []).map((customBadge, idx) => (
                <View
                  key={`custom-${idx}`}
                  className="flex-row items-center rounded-full px-3 py-2 border bg-blue-50 border-blue-300"
                >
                  <Ionicons name="ribbon" size={14} color={branding.primaryColor} />
                  <Text className="ml-1 text-xs font-semibold text-blue-700">
                    {customBadge.name}
                  </Text>
                </View>
              ))}
              {/* System badges */}
              {(badges.data?.badges || []).map((badge) => (
                <View
                  key={badge.id}
                  className={`flex-row items-center rounded-full px-3 py-2 border ${
                    badge.earned
                      ? "bg-yellow-50 border-yellow-300"
                      : "bg-gray-100 border-gray-200 opacity-50"
                  }`}
                >
                  <Text className="text-sm">{badge.emoji}</Text>
                  <Text
                    className={`ml-1 text-xs font-semibold ${
                      badge.earned ? "text-yellow-700" : "text-gray-400"
                    }`}
                  >
                    {badge.name}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
}
