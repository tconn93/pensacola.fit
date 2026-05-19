import React, { useState } from "react";
import { View, Text, Image, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Card } from "../ui/Card";

interface PhotoComparisonProps {
  beforePhoto?: string;
  afterPhoto?: string;
  beforeDate?: string;
  afterDate?: string;
  onTakePhoto?: () => void;
}

export function PhotoComparison({
  beforePhoto,
  afterPhoto,
  beforeDate,
  afterDate,
  onTakePhoto,
}: PhotoComparisonProps) {
  const [showAfter, setShowAfter] = useState(true);

  const currentPhoto = showAfter ? afterPhoto : beforePhoto;
  const currentDate = showAfter ? afterDate : beforeDate;

  return (
    <Card>
      <Text className="text-base font-semibold text-gray-800 mb-3">
        Progress Photos
      </Text>
      <View className="bg-gray-900 rounded-xl h-64 items-center justify-center overflow-hidden">
        {currentPhoto ? (
          <Image
            source={{ uri: currentPhoto }}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : (
          <TouchableOpacity
            onPress={onTakePhoto}
            className="items-center"
          >
            <Ionicons name="camera-outline" size={48} color="#9ca3af" />
            <Text className="text-gray-400 mt-2">Tap to take photo</Text>
          </TouchableOpacity>
        )}
        {currentDate && (
          <View className="absolute bottom-2 left-2 bg-black/60 rounded-lg px-3 py-1">
            <Text className="text-white text-sm">{currentDate}</Text>
          </View>
        )}
      </View>
      <View className="flex-row mt-3 space-x-2">
        <TouchableOpacity
          onPress={() => setShowAfter(false)}
          className={`flex-1 py-2 rounded-lg items-center ${!showAfter ? "bg-primary" : "bg-gray-100"}`}
        >
          <Text className={!showAfter ? "text-white font-semibold" : "text-gray-600"}>
            Before
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setShowAfter(true)}
          className={`flex-1 py-2 rounded-lg items-center ${showAfter ? "bg-primary" : "bg-gray-100"}`}
        >
          <Text className={showAfter ? "text-white font-semibold" : "text-gray-600"}>
            After
          </Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
}
