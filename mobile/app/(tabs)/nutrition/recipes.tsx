import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import {
  useRecipes,
  useCreateRecipe,
  useDeleteRecipe,
  useImportRecipe,
  type RecipeIngredient,
} from "@/lib/use-nutrition";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function RecipesScreen() {
  const router = useRouter();
  const { branding } = useTheme();
  const recipes = useRecipes();
  const createRecipe = useCreateRecipe();
  const deleteRecipe = useDeleteRecipe();
  const importRecipe = useImportRecipe();

  const [showCreate, setShowCreate] = useState(false);
  const [recipeName, setRecipeName] = useState("");
  const [recipeDesc, setRecipeDesc] = useState("");
  const [recipeServings, setRecipeServings] = useState("4");
  const [recipeInstructions, setRecipeInstructions] = useState("");
  const [ingredientName, setIngredientName] = useState("");
  const [ingredientQty, setIngredientQty] = useState("1");
  const [ingredientUnit, setIngredientUnit] = useState("serving");
  const [ingredientCal, setIngredientCal] = useState("");
  const [ingredientP, setIngredientP] = useState("");
  const [ingredientC, setIngredientC] = useState("");
  const [ingredientF, setIngredientF] = useState("");

  // Import URL state
  const [showImport, setShowImport] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [importedData, setImportedData] = useState<any>(null);

  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);

  const handleAddIngredient = () => {
    if (!ingredientName.trim()) {
      Alert.alert("Error", "Ingredient name is required");
      return;
    }
    setIngredients([
      ...ingredients,
      {
        name: ingredientName.trim(),
        quantity: parseFloat(ingredientQty) || 1,
        unit: ingredientUnit || "serving",
        calories: parseFloat(ingredientCal) || 0,
        proteinG: parseFloat(ingredientP) || 0,
        carbsG: parseFloat(ingredientC) || 0,
        fatG: parseFloat(ingredientF) || 0,
      },
    ]);
    setIngredientName("");
    setIngredientQty("1");
    setIngredientCal("");
    setIngredientP("");
    setIngredientC("");
    setIngredientF("");
  };

  const handleRemoveIngredient = (idx: number) => {
    setIngredients(ingredients.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!recipeName.trim()) {
      Alert.alert("Error", "Recipe name is required");
      return;
    }
    if (ingredients.length === 0) {
      Alert.alert("Error", "Add at least one ingredient");
      return;
    }
    try {
      await createRecipe.mutateAsync({
        name: recipeName.trim(),
        description: recipeDesc.trim() || undefined,
        ingredients,
        servings: parseInt(recipeServings, 10) || 4,
        instructions: recipeInstructions.trim() || undefined,
      });
      Alert.alert("Saved", "Recipe created successfully");
      setShowCreate(false);
      resetForm();
      recipes.refetch();
    } catch {
      Alert.alert("Error", "Failed to save recipe");
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert("Delete Recipe", `Delete "${name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteRecipe.mutateAsync(id);
            recipes.refetch();
          } catch {
            Alert.alert("Error", "Failed to delete recipe");
          }
        },
      },
    ]);
  };

  const handleImport = async () => {
    if (!importUrl.trim()) {
      Alert.alert("Error", "Enter a recipe URL");
      return;
    }
    try {
      const data = await importRecipe.mutateAsync(importUrl.trim());
      setImportedData(data);
    } catch {
      Alert.alert("Error", "Failed to import recipe from URL");
    }
  };

  const resetForm = () => {
    setRecipeName("");
    setRecipeDesc("");
    setRecipeServings("4");
    setRecipeInstructions("");
    setIngredients([]);
    setImportedData(null);
  };

  const totalCal = ingredients.reduce((s, i) => s + (i.calories || 0), 0);
  const servings = parseInt(recipeServings, 10) || 1;

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-lg font-bold text-gray-800">My Recipes</Text>
          <View className="flex-row space-x-2">
            <TouchableOpacity
              onPress={() => {
                setShowImport(true);
                setShowCreate(false);
                resetForm();
              }}
              className="px-3 py-2 bg-white border border-gray-200 rounded-lg flex-row items-center"
            >
              <Ionicons name="cloud-download-outline" size={16} color={branding.primaryColor} />
              <Text className="text-sm text-primary font-semibold ml-1">Import</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setShowCreate(true);
                setShowImport(false);
                resetForm();
              }}
              className="px-3 py-2 bg-primary rounded-lg flex-row items-center"
            >
              <Ionicons name="add" size={16} color="white" />
              <Text className="text-sm text-white font-semibold ml-1">New</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Import from URL */}
        {showImport && (
          <Card className="mb-4">
            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Import Recipe from URL
            </Text>
            <View className="flex-row space-x-2 mb-3">
              <View className="flex-1">
                <TextInput
                  className="h-12 bg-gray-50 border border-gray-200 rounded-lg px-3 text-base"
                  placeholder="https://..."
                  value={importUrl}
                  onChangeText={setImportUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <Button onPress={handleImport} loading={importRecipe.isPending}>
                Fetch
              </Button>
            </View>

            {importedData && (
              <View className="bg-gray-50 rounded-lg p-3">
                <Text className="font-semibold text-gray-800">{importedData.name}</Text>
                {importedData.ingredients && (
                  <Text className="text-sm text-gray-500 mt-1">
                    {importedData.ingredients.length} ingredients · {importedData.servings || "?"} servings
                  </Text>
                )}
                <Text className="text-xs text-gray-400 mt-2">
                  Review and create manually using the full recipe builder.
                </Text>
              </View>
            )}
          </Card>
        )}

        {/* Create Recipe Form */}
        {showCreate && (
          <Card className="mb-4">
            <Text className="text-sm font-semibold text-gray-700 mb-3">
              New Recipe
            </Text>
            <View className="mb-3">
              <Text className="text-xs text-gray-500 mb-1">Name</Text>
              <TextInput
                className="h-12 bg-gray-50 border border-gray-200 rounded-lg px-3"
                value={recipeName}
                onChangeText={setRecipeName}
                placeholder="e.g., Protein Pancakes"
              />
            </View>
            <View className="mb-3">
              <Text className="text-xs text-gray-500 mb-1">Description (optional)</Text>
              <TextInput
                className="h-12 bg-gray-50 border border-gray-200 rounded-lg px-3"
                value={recipeDesc}
                onChangeText={setRecipeDesc}
                placeholder="e.g., Fluffy high-protein breakfast"
              />
            </View>
            <View className="flex-row space-x-3 mb-3">
              <View className="flex-1">
                <Text className="text-xs text-gray-500 mb-1">Servings</Text>
                <TextInput
                  className="h-12 bg-gray-50 border border-gray-200 rounded-lg px-3 text-center"
                  value={recipeServings}
                  onChangeText={setRecipeServings}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Add Ingredient */}
            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Ingredients ({ingredients.length})
            </Text>
            <View className="bg-gray-50 rounded-lg p-3 mb-3">
              <View className="flex-row space-x-2 mb-2">
                <View className="flex-1">
                  <TextInput
                    className="h-10 bg-white border border-gray-200 rounded-lg px-2 text-sm"
                    value={ingredientName}
                    onChangeText={setIngredientName}
                    placeholder="Ingredient"
                  />
                </View>
                <View className="w-16">
                  <TextInput
                    className="h-10 bg-white border border-gray-200 rounded-lg px-2 text-sm text-center"
                    value={ingredientQty}
                    onChangeText={setIngredientQty}
                    keyboardType="numeric"
                    placeholder="Qty"
                  />
                </View>
                <View className="w-20">
                  <TextInput
                    className="h-10 bg-white border border-gray-200 rounded-lg px-2 text-sm"
                    value={ingredientUnit}
                    onChangeText={setIngredientUnit}
                    placeholder="unit"
                  />
                </View>
              </View>
              <View className="flex-row space-x-2 mb-2">
                <View className="flex-1">
                  <TextInput
                    className="h-10 bg-white border border-gray-200 rounded-lg px-2 text-sm text-center"
                    value={ingredientCal}
                    onChangeText={setIngredientCal}
                    keyboardType="numeric"
                    placeholder="Cal"
                  />
                </View>
                <View className="flex-1">
                  <TextInput
                    className="h-10 bg-white border border-gray-200 rounded-lg px-2 text-sm text-center"
                    value={ingredientP}
                    onChangeText={setIngredientP}
                    keyboardType="numeric"
                    placeholder="P(g)"
                  />
                </View>
                <View className="flex-1">
                  <TextInput
                    className="h-10 bg-white border border-gray-200 rounded-lg px-2 text-sm text-center"
                    value={ingredientC}
                    onChangeText={setIngredientC}
                    keyboardType="numeric"
                    placeholder="C(g)"
                  />
                </View>
                <View className="flex-1">
                  <TextInput
                    className="h-10 bg-white border border-gray-200 rounded-lg px-2 text-sm text-center"
                    value={ingredientF}
                    onChangeText={setIngredientF}
                    keyboardType="numeric"
                    placeholder="F(g)"
                  />
                </View>
              </View>
              <Button onPress={handleAddIngredient} size="sm" variant="outline">
                Add Ingredient
              </Button>
            </View>

            {/* Ingredient List */}
            {ingredients.map((ing, idx) => (
              <View
                key={idx}
                className="flex-row items-center bg-gray-50 rounded-lg px-3 py-2 mb-1"
              >
                <View className="flex-1">
                  <Text className="text-sm font-medium text-gray-800">{ing.name}</Text>
                  <Text className="text-xs text-gray-500">
                    {ing.quantity} {ing.unit} · {ing.calories}cal · P:{ing.proteinG} C:{ing.carbsG} F:{ing.fatG}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => handleRemoveIngredient(idx)}>
                  <Ionicons name="close-circle" size={20} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))}

            {/* Macros preview */}
            {ingredients.length > 0 && (
              <View className="bg-gray-50 rounded-lg p-3 mt-3">
                <Text className="text-sm font-semibold text-gray-700 mb-1">Totals</Text>
                <Text className="text-sm text-gray-600">
                  {totalCal} cal · P:{ingredients.reduce((s, i) => s + i.proteinG, 0)}g · C:{ingredients.reduce((s, i) => s + i.carbsG, 0)}g · F:{ingredients.reduce((s, i) => s + i.fatG, 0)}g
                </Text>
                <Text className="text-xs text-gray-500 mt-1">
                  Per serving ({servings}): {Math.round(totalCal / servings)} cal
                </Text>
              </View>
            )}

            <View className="mb-3 mt-3">
              <Text className="text-xs text-gray-500 mb-1">Instructions (optional)</Text>
              <TextInput
                className="h-24 bg-gray-50 border border-gray-200 rounded-lg px-3 text-sm"
                value={recipeInstructions}
                onChangeText={setRecipeInstructions}
                placeholder="Step-by-step instructions..."
                multiline
                textAlignVertical="top"
              />
            </View>

            <Button onPress={handleSave} loading={createRecipe.isPending}>
              Save Recipe
            </Button>
          </Card>
        )}

        {/* Recipe List */}
        {recipes.isLoading ? (
          <Card className="items-center py-4">
            <ActivityIndicator size="small" color={branding.primaryColor} />
          </Card>
        ) : recipes.data && recipes.data.length > 0 ? (
          recipes.data.map((recipe) => (
            <Card key={recipe.id} className="mb-2">
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-base font-semibold text-gray-800">{recipe.name}</Text>
                  {recipe.description && (
                    <Text className="text-sm text-gray-500 mt-0.5">{recipe.description}</Text>
                  )}
                  <View className="flex-row items-center mt-1 space-x-2">
                    <Badge label={`${recipe.servings} servings`} variant="default" size="sm" />
                    <Badge
                      label={`${recipe.perServing?.calories || Math.round(recipe.totalCalories / recipe.servings)} cal/svg`}
                      variant="info"
                      size="sm"
                    />
                    {recipe.isPublic && <Badge label="Public" variant="success" size="sm" />}
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => handleDelete(recipe.id, recipe.name)}
                  className="ml-2"
                >
                  <Ionicons name="trash-outline" size={20} color="#9ca3af" />
                </TouchableOpacity>
              </View>
            </Card>
          ))
        ) : (
          <Card className="items-center py-4">
            <Text className="text-gray-400">
              No recipes yet. Create or import your first recipe.
            </Text>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
