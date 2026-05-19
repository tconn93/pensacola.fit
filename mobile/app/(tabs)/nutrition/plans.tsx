import React from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import { useMealPlans } from "@/lib/use-nutrition";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";

export default function MealPlans() {
  const { branding } = useTheme();
  const plans = useMealPlans();

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <FlatList
        data={plans.data?.plans || []}
        keyExtractor={(item) => item.id}
        className="flex-1 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={plans.isRefetching}
            onRefresh={() => plans.refetch()}
            tintColor={branding.primaryColor}
          />
        }
        ListEmptyComponent={
          plans.isLoading ? (
            <View className="items-center py-10">
              <ActivityIndicator size="large" color={branding.primaryColor} />
            </View>
          ) : (
            <View className="items-center py-20">
              <Ionicons name="nutrition-outline" size={64} color="#d1d5db" />
              <Text className="text-xl text-gray-400 mt-4 text-center">
                No meal plans yet
              </Text>
              <Text className="text-gray-400 text-sm mt-1 text-center">
                Your coach will assign meal plans here
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Card className="mb-3">
            <View className="flex-row items-start justify-between">
              <View className="flex-1">
                <Text className="text-xl font-bold text-gray-900">
                  {item.name}
                </Text>
                <View className="flex-row flex-wrap gap-1 mt-2">
                  <Badge
                    label={`${item.meals.length} meals/day`}
                    variant="info"
                    size="sm"
                  />
                  <Badge
                    label={`${item.schedule.durationDays} days`}
                    variant="info"
                    size="sm"
                  />
                  {item.isTemplate && (
                    <Badge label="Archived" variant="default" size="sm" />
                  )}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#d1d5db" />
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
