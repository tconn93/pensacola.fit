import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import { useExercises } from "@/lib/use-workouts";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const MUSCLE_GROUPS = [
  "All",
  "CHEST",
  "BACK",
  "SHOULDERS",
  "BICEPS",
  "TRICEPS",
  "LEGS",
  "GLUTES",
  "ABS",
  "CARDIO",
];

const EQUIPMENT = ["All", "DUMBBELL", "BARBELL", "BODYWEIGHT", "CABLE", "MACHINE", "KETTLEBELL"];

const DIFFICULTY = ["All", "BEGINNER", "INTERMEDIATE", "ADVANCED"];

export default function ExerciseLibrary() {
  const router = useRouter();
  const { branding } = useTheme();
  const [search, setSearch] = useState("");
  const [muscleGroup, setMuscleGroup] = useState("All");
  const [equipment, setEquipment] = useState("All");
  const [difficulty, setDifficulty] = useState("All");

  const filters = useMemo(() => {
    const f: Record<string, string> = {};
    if (muscleGroup !== "All") f.muscleGroup = muscleGroup;
    if (equipment !== "All") f.equipment = equipment;
    if (difficulty !== "All") f.difficulty = difficulty;
    if (search.trim()) f.search = search.trim();
    return f;
  }, [search, muscleGroup, equipment, difficulty]);

  const exercises = useExercises(filters);

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      {/* Search */}
      <View className="px-5 pt-4">
        <View className="flex-row items-center bg-white border border-gray-200 rounded-xl px-4 h-12">
          <Ionicons name="search-outline" size={20} color="#9ca3af" />
          <TextInput
            className="flex-1 ml-2 text-base"
            placeholder="Search exercises..."
            placeholderTextColor="#9ca3af"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={20} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filters */}
      <View className="mt-3">
        <FilterRow
          title="Muscle"
          options={MUSCLE_GROUPS}
          selected={muscleGroup}
          onSelect={setMuscleGroup}
        />
        <FilterRow
          title="Equipment"
          options={EQUIPMENT}
          selected={equipment}
          onSelect={setEquipment}
        />
        <FilterRow
          title="Level"
          options={DIFFICULTY}
          selected={difficulty}
          onSelect={setDifficulty}
        />
      </View>

      {/* Exercise List */}
      <FlatList
        data={exercises.data?.exercises || []}
        keyExtractor={(item) => item.id}
        className="flex-1 px-5 mt-3"
        contentContainerStyle={{ paddingBottom: 24 }}
        ListEmptyComponent={
          exercises.isLoading ? (
            <View className="items-center py-10">
              <ActivityIndicator size="large" color={branding.primaryColor} />
            </View>
          ) : (
            <View className="items-center py-10">
              <Ionicons name="barbell-outline" size={64} color="#d1d5db" />
              <Text className="text-gray-400 mt-4">No exercises found</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Card className="mb-2">
            <View className="flex-row items-start justify-between">
              <View className="flex-1">
                <Text className="text-base font-semibold text-gray-800">
                  {item.name}
                </Text>
                {item.description && (
                  <Text className="text-sm text-gray-500 mt-0.5" numberOfLines={2}>
                    {item.description}
                  </Text>
                )}
                <View className="flex-row flex-wrap gap-1 mt-2">
                  {item.muscleGroups?.map((mg) => (
                    <Badge key={mg} label={mg} variant="info" size="sm" />
                  ))}
                  <Badge label={item.difficulty} variant="default" size="sm" />
                </View>
              </View>
              {item.videoUrl && (
                <View className="bg-blue-100 rounded-full p-1.5 ml-2">
                  <Ionicons name="play" size={18} color="#1a73e8" />
                </View>
              )}
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}

function FilterRow({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string;
  options: string[];
  selected: string;
  onSelect: (val: string) => void;
}) {
  return (
    <View className="mb-2">
      <Text className="text-xs font-semibold text-gray-500 uppercase px-5 mb-1">
        {title}
      </Text>
      <FlatList
        horizontal
        data={options}
        keyExtractor={(item) => item}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => onSelect(item)}
            className={cn(
              "px-4 py-1.5 rounded-full mr-2 border",
              selected === item
                ? "bg-primary border-primary"
                : "bg-white border-gray-200"
            )}
          >
            <Text
              className={cn(
                "text-sm font-semibold",
                selected === item ? "text-white" : "text-gray-600"
              )}
            >
              {item === "All" ? "All" : item.charAt(0) + item.slice(1).toLowerCase()}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
