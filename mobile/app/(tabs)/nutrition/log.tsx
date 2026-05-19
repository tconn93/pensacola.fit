import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  Image,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useTheme } from "@/lib/theme";
import {
  useLogFood,
  useLogRecipe,
  useSearchFood,
  useBarcodeLookup,
  useRecentFoods,
  useFrequentFoods,
  useRecipes,
  useCopyDay,
} from "@/lib/use-nutrition";
import { apiFetch, getApiUrl } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"];
const TABS = ["Manual", "Frequent", "Recipes"] as const;

export default function FoodLogging() {
  const router = useRouter();
  const { branding } = useTheme();
  const { token } = useAuth();
  const logFood = useLogFood();
  const logRecipe = useLogRecipe();
  const barcodeLookup = useBarcodeLookup();
  const recentFoods = useRecentFoods();
  const frequentFoods = useFrequentFoods();
  const recipes = useRecipes();
  const copyDay = useCopyDay();

  const [activeTab, setActiveTab] = useState<string>("Manual");
  const [foodName, setFoodName] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [mealType, setMealType] = useState<string>("lunch");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [servingQty, setServingQty] = useState("1");
  const [servingUnit, setServingUnit] = useState("serving");
  const [notes, setNotes] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Barcode scanner state
  const [showScanner, setShowScanner] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const searchQuery = useSearchFood(foodName);

  const handleSearch = () => {
    if (searchQuery.data?.results) {
      setSearchResults(searchQuery.data.results);
    }
  };

  const handleSelectFood = (result: any) => {
    setFoodName(result.foodName);
    if (result.calories) setCalories(String(result.calories));
    if (result.macros?.protein) setProtein(String(result.macros.protein));
    if (result.macros?.carbs) setCarbs(String(result.macros.carbs));
    if (result.macros?.fat) setFat(String(result.macros.fat));
    if (result.servingQty) setServingQty(String(result.servingQty));
    if (result.servingUnit) setServingUnit(result.servingUnit);
    setSearchResults([]);
    setShowManual(true);
  };

  const handleSelectFrequent = (food: { foodName: string; brandName?: string; calories?: number; macros?: any }) => {
    setFoodName(food.foodName);
    if (food.calories) setCalories(String(food.calories));
    if (food.macros) {
      setProtein(String(food.macros.protein || food.macros.proteinG || 0));
      setCarbs(String(food.macros.carbs || food.macros.carbsG || 0));
      setFat(String(food.macros.fat || food.macros.fatG || 0));
    }
    setShowManual(true);
    setActiveTab("Manual");
  };

  const handleLogRecipeServing = async (recipeId: string, recipeName: string) => {
    try {
      await logRecipe.mutateAsync(recipeId);
      Alert.alert("Logged", `Logged 1 serving of ${recipeName}`);
      router.back();
    } catch {
      Alert.alert("Error", "Failed to log recipe serving");
    }
  };

  const handleCopyYesterday = async () => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const fromDate = yesterday.toISOString().split("T")[0];
    const toDate = today.toISOString().split("T")[0];

    try {
      const result = await copyDay.mutateAsync({ fromDate, toDate });
      Alert.alert("Copied", `Copied ${result.copied} food entries from yesterday`);
      router.back();
    } catch (err: any) {
      Alert.alert("Error", "Failed to copy entries from yesterday. Try logging manually.");
    }
  };

  // ── Barcode Scanner Handlers ──

  const handleOpenScanner = async () => {
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        Alert.alert("Camera Permission", "Camera access is needed to scan barcodes.");
        return;
      }
    }
    setScanned(false);
    setShowScanner(true);
  };

  const handleBarcodeScanned = useCallback(
    async ({ data }: { data: string }) => {
      if (scanned) return;
      setScanned(true);
      setShowScanner(false);

      try {
        const product = await barcodeLookup.mutateAsync(data);
        if (product) {
          setFoodName(product.foodName || "");
          if (product.brandName)
            setFoodName((prev) => (prev ? `${prev} (${product.brandName})` : product.brandName!));
          if (product.calories) setCalories(String(product.calories));
          if (product.macros) {
            setProtein(String(product.macros.proteinG || 0));
            setCarbs(String(product.macros.carbsG || 0));
            setFat(String(product.macros.fatG || 0));
          }
          if (product.servingQty) setServingQty(String(product.servingQty));
          if (product.servingUnit) setServingUnit(product.servingUnit);
          setShowManual(true);
          Alert.alert("Found", `Scanned: ${product.foodName}`);
        }
      } catch (err: any) {
        if (err.status === 404) {
          Alert.alert(
            "Product Not Found",
            `Barcode ${data} was not found in the database. Please enter the food details manually.`,
            [{ text: "OK", onPress: () => setShowManual(true) }]
          );
          setFoodName(`Barcode: ${data}`);
        } else {
          Alert.alert("Scan Error", "Failed to look up barcode. Please try again.");
        }
      }
    },
    [scanned, barcodeLookup]
  );

  // ── Photo Upload Handlers ──

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Camera Permission", "Camera access is needed to take meal photos.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      uploadPhoto(result.assets[0].uri);
    }
  };

  const handlePickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Gallery Permission", "Photo library access is needed to select meal photos.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      uploadPhoto(result.assets[0].uri);
    }
  };

  const uploadPhoto = async (uri: string) => {
    setIsUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("photo", {
        uri,
        type: "image/jpeg",
        name: `meal-${Date.now()}.jpg`,
      } as any);

      const response = await fetch(`${getApiUrl()}/api/nutrition/food-entries/photo`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        Alert.alert("Photo Uploaded", "Your meal photo has been uploaded and is being analyzed.");
      } else {
        Alert.alert("Upload Failed", "Failed to upload photo. Please try again.");
      }
    } catch {
      Alert.alert("Upload Failed", "Network error while uploading photo.");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // ── Submit Handler ──

  const handleSubmit = async () => {
    if (!foodName.trim()) {
      Alert.alert("Error", "Please enter a food name");
      return;
    }
    try {
      await logFood.mutateAsync({
        foodName: foodName.trim(),
        mealType,
        calories: calories ? parseFloat(calories) : undefined,
        macros:
          protein || carbs || fat
            ? {
                protein: parseFloat(protein) || 0,
                carbs: parseFloat(carbs) || 0,
                fat: parseFloat(fat) || 0,
              }
            : undefined,
        servingQty: servingQty ? parseFloat(servingQty) : undefined,
        servingUnit: servingUnit || undefined,
        notes: notes.trim() || undefined,
      });
      router.back();
    } catch (err) {
      Alert.alert("Error", "Failed to log food. Please try again.");
    }
  };

  const freqFoods = activeTab === "Frequent"
    ? frequentFoods.data || recentFoods.data || []
    : [];

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        {/* Tab Switcher */}
        <View className="flex-row bg-white border border-gray-200 rounded-xl p-1 mb-4">
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-lg items-center ${
                activeTab === tab ? "bg-primary" : "bg-transparent"
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  activeTab === tab ? "text-white" : "text-gray-500"
                }`}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* === MANUAL TAB === */}
        {activeTab === "Manual" && (
          <>
            {/* Meal Type Selector */}
            <Text className="text-sm font-semibold text-gray-500 uppercase mb-2">Meal Type</Text>
            <View className="flex-row space-x-2 mb-4">
              {MEAL_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  onPress={() => setMealType(type)}
                  className={`px-4 py-2 rounded-full border ${
                    mealType === type
                      ? "bg-primary border-primary"
                      : "bg-white border-gray-200"
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold capitalize ${
                      mealType === type ? "text-white" : "text-gray-600"
                    }`}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Copy from Yesterday */}
            <TouchableOpacity
              onPress={handleCopyYesterday}
              className="bg-white border border-dashed border-gray-300 rounded-xl p-3 mb-4 flex-row items-center justify-center"
            >
              <Ionicons name="copy-outline" size={20} color={branding.primaryColor} />
              <Text className="text-sm text-primary font-semibold ml-2">
                Copy from yesterday
              </Text>
            </TouchableOpacity>

            {/* Search */}
            <Text className="text-sm font-semibold text-gray-500 uppercase mb-2">Food Name</Text>
            <View className="flex-row space-x-2 mb-2">
              <View className="flex-1">
                <TextInput
                  className="h-14 bg-white border border-gray-200 rounded-xl px-4 text-base"
                  placeholder="Search food or enter manually..."
                  placeholderTextColor="#9ca3af"
                  value={foodName}
                  onChangeText={(text) => {
                    setFoodName(text);
                    if (text.length >= 2) {
                      handleSearch();
                    } else {
                      setSearchResults([]);
                    }
                  }}
                />
              </View>
              <TouchableOpacity
                className="w-14 h-14 bg-white border border-gray-200 rounded-xl items-center justify-center"
                onPress={handleOpenScanner}
              >
                <Ionicons name="barcode-outline" size={24} color={branding.primaryColor} />
              </TouchableOpacity>
            </View>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <View className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden">
                {searchResults.map((result, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => handleSelectFood(result)}
                    className={`p-4 ${idx < searchResults.length - 1 ? "border-b border-gray-100" : ""}`}
                  >
                    <Text className="text-base font-semibold text-gray-800">
                      {result.foodName}
                    </Text>
                    <Text className="text-sm text-gray-500">
                      {result.brandName ? `${result.brandName} · ` : ""}
                      {result.calories ? `${result.calories} cal` : ""}
                      {result.servingQty
                        ? ` · ${result.servingQty} ${result.servingUnit}`
                        : ""}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Photo Upload Section */}
            {photoUri ? (
              <View className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-4">
                <Image source={{ uri: photoUri }} className="w-full h-48" resizeMode="cover" />
                <View className="p-3 flex-row items-center justify-between">
                  <Text className="text-sm text-gray-600">
                    {isUploadingPhoto ? "Uploading..." : "Photo uploaded"}
                  </Text>
                  {isUploadingPhoto && (
                    <ActivityIndicator size="small" color={branding.primaryColor} />
                  )}
                </View>
              </View>
            ) : (
              <View className="flex-row space-x-2 mb-4">
                <TouchableOpacity
                  className="flex-1 bg-white border border-dashed border-gray-300 rounded-xl p-4 items-center"
                  onPress={handleTakePhoto}
                >
                  <Ionicons name="camera-outline" size={32} color={branding.primaryColor} />
                  <Text className="text-sm text-primary font-semibold mt-1">Take Photo</Text>
                  <Text className="text-xs text-gray-400 mt-0.5">Use camera</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 bg-white border border-dashed border-gray-300 rounded-xl p-4 items-center"
                  onPress={handlePickPhoto}
                >
                  <Ionicons name="images-outline" size={32} color={branding.primaryColor} />
                  <Text className="text-sm text-primary font-semibold mt-1">Choose Photo</Text>
                  <Text className="text-xs text-gray-400 mt-0.5">From gallery</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Manual Entry */}
            {showManual && (
              <View>
                <Text className="text-sm font-semibold text-gray-500 uppercase mb-2 mt-2">
                  Nutrition Info
                </Text>
                <Card>
                  <View className="flex-row space-x-3 mb-3">
                    <View className="flex-1">
                      <Input
                        label="Calories"
                        value={calories}
                        onChangeText={setCalories}
                        keyboardType="numeric"
                        placeholder="kcal"
                      />
                    </View>
                    <View className="flex-1">
                      <Input
                        label="Serving"
                        value={servingQty}
                        onChangeText={setServingQty}
                        keyboardType="numeric"
                        placeholder="Qty"
                      />
                    </View>
                  </View>
                  <Text className="text-sm font-medium text-gray-600 mb-2">Macros (grams)</Text>
                  <View className="flex-row space-x-3">
                    <View className="flex-1">
                      <TextInput
                        className="h-12 bg-gray-50 border border-gray-200 rounded-lg px-3 text-center"
                        placeholder="Protein"
                        keyboardType="numeric"
                        value={protein}
                        onChangeText={setProtein}
                      />
                      <Text className="text-xs text-gray-500 text-center mt-0.5">Protein</Text>
                    </View>
                    <View className="flex-1">
                      <TextInput
                        className="h-12 bg-gray-50 border border-gray-200 rounded-lg px-3 text-center"
                        placeholder="Carbs"
                        keyboardType="numeric"
                        value={carbs}
                        onChangeText={setCarbs}
                      />
                      <Text className="text-xs text-gray-500 text-center mt-0.5">Carbs</Text>
                    </View>
                    <View className="flex-1">
                      <TextInput
                        className="h-12 bg-gray-50 border border-gray-200 rounded-lg px-3 text-center"
                        placeholder="Fat"
                        keyboardType="numeric"
                        value={fat}
                        onChangeText={setFat}
                      />
                      <Text className="text-xs text-gray-500 text-center mt-0.5">Fat</Text>
                    </View>
                  </View>
                </Card>

                <Input
                  label="Notes"
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="e.g., Homemade, restaurant..."
                  className="mt-3"
                />
              </View>
            )}
          </>
        )}

        {/* === FREQUENT TAB === */}
        {activeTab === "Frequent" && (
          <View>
            <Text className="text-sm font-semibold text-gray-500 uppercase mb-3">
              Frequently Logged Foods
            </Text>
            {frequentFoods.isLoading || recentFoods.isLoading ? (
              <Card className="items-center py-4">
                <ActivityIndicator size="small" color={branding.primaryColor} />
              </Card>
            ) : freqFoods.length > 0 ? (
              freqFoods.map((food, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => handleSelectFrequent(food)}
                  className="bg-white border border-gray-200 rounded-xl p-4 mb-2"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1">
                      <Text className="text-base font-semibold text-gray-800">{food.foodName}</Text>
                      <Text className="text-sm text-gray-500">
                        {food.brandName ? `${food.brandName} · ` : ""}
                        Logged {food.count}x
                        {food.calories ? ` · ${food.calories} cal` : ""}
                      </Text>
                    </View>
                    <View className="flex-row items-center">
                      <Badge label={`${food.count}x`} variant="info" size="sm" />
                      <Ionicons name="add-circle" size={24} color={branding.primaryColor} className="ml-2" />
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            ) : (
              <Card className="items-center py-4">
                <Text className="text-gray-400">
                  Start logging food to see your frequent items here
                </Text>
              </Card>
            )}
          </View>
        )}

        {/* === RECIPES TAB === */}
        {activeTab === "Recipes" && (
          <View>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-sm font-semibold text-gray-500 uppercase">Your Recipes</Text>
              <TouchableOpacity
                onPress={() => router.push("/(tabs)/nutrition/recipes" as any)}
              >
                <Text className="text-sm text-primary font-semibold">Manage</Text>
              </TouchableOpacity>
            </View>
            {recipes.isLoading ? (
              <Card className="items-center py-4">
                <ActivityIndicator size="small" color={branding.primaryColor} />
              </Card>
            ) : recipes.data && recipes.data.length > 0 ? (
              recipes.data.map((recipe) => (
                <TouchableOpacity
                  key={recipe.id}
                  onPress={() => handleLogRecipeServing(recipe.id, recipe.name)}
                  className="bg-white border border-gray-200 rounded-xl p-4 mb-2"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1">
                      <Text className="text-base font-semibold text-gray-800">{recipe.name}</Text>
                      <Text className="text-sm text-gray-500">
                        {recipe.servings} servings
                        {recipe.perServing
                          ? ` · ${recipe.perServing.calories} cal/serving`
                          : ` · ${Math.round(recipe.totalCalories / recipe.servings)} cal/serving`}
                      </Text>
                      {recipe.perServing && (
                        <Text className="text-xs text-gray-400 mt-0.5">
                          P:{recipe.perServing.proteinG}g C:{recipe.perServing.carbsG}g F:{recipe.perServing.fatG}g per serving
                        </Text>
                      )}
                    </View>
                    <View className="bg-primary/10 rounded-full px-3 py-1.5">
                      <Text className="text-xs font-semibold text-primary">Log</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            ) : (
              <Card className="items-center py-4">
                <Text className="text-gray-400">
                  No recipes yet. Create one to quickly log custom meals.
                </Text>
              </Card>
            )}
          </View>
        )}
      </ScrollView>

      {/* Submit */}
      {activeTab === "Manual" && showManual && (
        <View className="px-5 py-4 bg-white border-t border-gray-200">
          <Button onPress={handleSubmit} loading={logFood.isPending} size="lg" className="w-full">
            Log Food
          </Button>
        </View>
      )}

      {/* Barcode Scanner Modal */}
      <Modal
        visible={showScanner}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setShowScanner(false)}
      >
        <View style={StyleSheet.absoluteFill} className="bg-black">
          {cameraPermission?.granted ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              barcodeScannerSettings={{
                barcodeTypes: [
                  "ean13",
                  "ean8",
                  "upc_a",
                  "upc_e",
                  "code128",
                  "code39",
                  "code93",
                  "codabar",
                  "itf14",
                  "qr",
                ],
              }}
              onBarcodeScanned={handleBarcodeScanned}
            />
          ) : (
            <View className="flex-1 items-center justify-center px-6">
              <Text className="text-white text-lg text-center mb-4">
                Camera access is needed to scan barcodes
              </Text>
              <Button onPress={handleOpenScanner}>Grant Permission</Button>
            </View>
          )}

          {/* Scanner overlay frame */}
          <View className="absolute inset-0 items-center justify-center">
            <View className="w-64 h-64 border-2 border-white/60 rounded-2xl">
              <View className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary rounded-tl-lg" />
              <View className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary rounded-tr-lg" />
              <View className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary rounded-bl-lg" />
              <View className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary rounded-br-lg" />
            </View>
          </View>

          {/* Scanner controls */}
          <View className="absolute bottom-0 left-0 right-0 p-8 items-center">
            <Text className="text-white text-base mb-6 text-center px-4">
              Position the barcode within the frame
            </Text>
            <TouchableOpacity
              className="w-16 h-16 rounded-full bg-white/20 items-center justify-center"
              onPress={() => setShowScanner(false)}
            >
              <Ionicons name="close" size={32} color="white" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
