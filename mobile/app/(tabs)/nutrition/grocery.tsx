import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import {
  useCurrentGroceryList,
  useToggleGroceryItem,
  useRegenerateGroceryList,
  GroceryCategory,
  GroceryItem as GroceryItemType,
} from "@/lib/use-grocery-list";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { GroceryItem } from "@/components/nutrition/GroceryItem";

const CATEGORY_ORDER: GroceryCategory[] = [
  "Produce",
  "Proteins",
  "Dairy & Eggs",
  "Pantry",
  "Frozen",
  "Herbs & Spices",
];

const CATEGORY_ICONS: Record<string, string> = {
  Produce: "leaf-outline",
  Proteins: "nutrition-outline",
  "Dairy & Eggs": "egg-outline",
  Pantry: "file-tray-full-outline",
  Frozen: "snow-outline",
  "Herbs & Spices": "flask-outline",
};

export default function GroceryListScreen() {
  const { branding } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const groceryList = useCurrentGroceryList();
  const toggleItem = useToggleGroceryItem();
  const regenerate = useRegenerateGroceryList();

  const list = groceryList.data?.list;

  const grouped = useMemo(() => {
    if (!list?.items) return {};
    const groups: Record<string, GroceryItemType[]> = {};
    for (const item of list.items) {
      const cat = item.category || "Pantry";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    }
    return groups;
  }, [list]);

  const totalItems = list?.items?.length || 0;
  const purchasedCount = list?.items?.filter((i) => i.purchased).length || 0;

  const handleExport = async () => {
    if (!list) return;

    let text = `${list.name}\n`;
    text += `Week of ${new Date(list.weekStart).toLocaleDateString()}\n\n`;

    for (const cat of CATEGORY_ORDER) {
      const items = grouped[cat];
      if (!items || items.length === 0) continue;
      text += `── ${cat} ──\n`;
      for (const item of items) {
        text += `${item.purchased ? "☑" : "☐"} ${item.name} - ${item.quantity} ${item.unit}`;
        if (item.healthySwap && !item.purchased) {
          text += `  💡 Swap: ${item.healthySwap}`;
        }
        text += "\n";
      }
      text += "\n";
    }

    try {
      await Share.share({ message: text, title: list.name });
    } catch {
      // User cancelled
    }
  };

  const handleRegenerate = async () => {
    Alert.alert(
      "Regenerate Grocery List",
      "This will create a fresh grocery list from your current meal plan. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Regenerate",
          onPress: async () => {
            try {
              await regenerate.mutateAsync();
            } catch {
              Alert.alert("Error", "Failed to regenerate. Please try again.");
            }
          },
        },
      ]
    );
  };

  if (groceryList.isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 justify-center items-center">
        <ActivityIndicator size="large" color={branding.primaryColor} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await groceryList.refetch();
              setRefreshing(false);
            }}
            tintColor={branding.primaryColor}
          />
        }
      >
        {/* Header */}
        <View className="px-5 pt-4">
          <Card>
            <Text className="text-2xl font-bold text-gray-900">
              {list?.name || "Grocery List"}
            </Text>
            <Text className="text-gray-500 mt-1">
              Week of{" "}
              {list?.weekStart
                ? new Date(list.weekStart).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                  })
                : "current week"}
            </Text>
            <View className="mt-3">
              <ProgressBar
                progress={totalItems > 0 ? purchasedCount / totalItems : 0}
                color={branding.secondaryColor}
                height={8}
                showLabel
                label="Shopping Progress"
              />
            </View>
          </Card>
        </View>

        {/* Actions */}
        <View className="px-5 mt-3 flex-row space-x-2">
          <TouchableOpacity
            onPress={handleExport}
            className="flex-1 flex-row items-center justify-center bg-white border border-gray-200 rounded-xl py-3"
          >
            <Ionicons name="share-outline" size={18} color={branding.primaryColor} />
            <Text className="ml-1 text-sm font-semibold text-primary">Share</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleRegenerate}
            className="flex-1 flex-row items-center justify-center bg-white border border-gray-200 rounded-xl py-3"
          >
            <Ionicons name="refresh-outline" size={18} color={branding.accentColor} />
            <Text className="ml-1 text-sm font-semibold text-red-500">Regenerate</Text>
          </TouchableOpacity>
        </View>

        {/* Grocery List by Category */}
        {totalItems === 0 ? (
          <View className="px-5 mt-10 items-center">
            <Ionicons name="cart-outline" size={80} color="#d1d5db" />
            <Text className="text-xl text-gray-400 mt-4 text-center">
              No grocery list yet
            </Text>
            <Text className="text-gray-400 text-sm mt-1 text-center px-8">
              Your grocery list will be auto-generated from your meal plan
            </Text>
            <Button
              onPress={handleRegenerate}
              loading={regenerate.isPending}
              className="mt-6"
            >
              Generate from Meal Plan
            </Button>
          </View>
        ) : (
          CATEGORY_ORDER.map((cat) => {
            const items = grouped[cat];
            if (!items || items.length === 0) return null;

            const catPurchased = items.filter((i) => i.purchased).length;
            const catTotal = items.length;

            return (
              <View key={cat} className="px-5 mt-4">
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center">
                    <View
                      className="w-8 h-8 rounded-lg items-center justify-center mr-2"
                      style={{ backgroundColor: branding.primaryColor + "15" }}
                    >
                      <Ionicons
                        name={CATEGORY_ICONS[cat] as any}
                        size={18}
                        color={branding.primaryColor}
                      />
                    </View>
                    <Text className="text-base font-bold text-gray-800">
                      {cat}
                    </Text>
                  </View>
                  <Badge
                    label={`${catPurchased}/${catTotal}`}
                    variant={catPurchased === catTotal ? "success" : "info"}
                  />
                </View>
                {items.map((item, idx) => (
                  <GroceryItem
                    key={idx}
                    name={item.name}
                    quantity={item.quantity}
                    unit={item.unit}
                    category={item.category}
                    purchased={item.purchased}
                    healthySwap={item.healthySwap}
                    onToggle={() => {
                      if (!list) return;
                      const itemIndex = list.items.findIndex(
                        (i) => i.name === item.name && i.category === item.category
                      );
                      if (itemIndex >= 0) {
                        toggleItem.mutate({
                          listId: list.id,
                          itemIndex,
                          purchased: !item.purchased,
                        });
                      }
                    }}
                  />
                ))}
              </View>
            );
          })
        )}

        {/* Bottom Spacer */}
        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
}
