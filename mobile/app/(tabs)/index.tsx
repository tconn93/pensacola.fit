import React from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-context';
import * as Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';

const API_URL = Constants.expoConfig?.extra?.apiUrl ?? 'http://localhost:3001';

interface Plan {
  id: string;
  name: string;
  description: string;
  duration: string;
}

export default function Workouts() {
  const { token } = useAuth();

  const { data, isLoading, error } = useQuery({
    queryKey: ['workouts', 'plans'],
    queryFn: async (): Promise<{ plans: Plan[] }> => {
      if (!token) throw new Error('No token');
      const response = await fetch(`${API_URL}/api/workouts/plans`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch plans');
      }
      return response.json();
    },
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <SafeAreaView className=\"flex-1 bg-gray-50 justify-center items-center\">
        <ActivityIndicator size=\"large\" color=\"#3b82f6\" />
        <Text className=\"mt-4 text-lg text-gray-600\">Loading workouts...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView className=\"flex-1 bg-gray-50 justify-center items-center p-8\">
        <Ionicons name=\"alert-circle-outline\" size={64} color=\"#ef4444\" />
        <Text className=\"text-2xl font-bold text-red-600 mt-4 text-center\">Error loading workouts</Text>
        <Text className=\"text-gray-600 mt-2 text-center\">{error.message}</Text>
        <TouchableOpacity
          className=\"mt-6 bg-blue-600 rounded-lg px-6 py-3\"
          onPress={() => {} } // refetch
        >
          <Text className=\"text-white font-semibold\">Retry</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className=\"flex-1 bg-gray-50\">
      <FlatList
        data={data?.plans || []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity className=\"bg-white m-3 p-6 rounded-2xl shadow-lg border border-gray-100\">
            <Text className=\"text-2xl font-bold text-gray-900 mb-2\">{item.name}</Text>
            <Text className=\"text-gray-600 mb-3\">{item.description}</Text>
            <View className=\"flex-row items-center\">
              <Ionicons name=\"time-outline\" size={20} color=\"#6b7280\" />
              <Text className=\"ml-2 text-gray-600 font-semibold\">{item.duration}</Text>
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={
          <View className=\"flex-1 justify-center items-center p-20\">
            <Ionicons name=\"document-outline\" size={64} color=\"#9ca3af\" />
            <Text className=\"text-2xl text-gray-500 mt-4 text-center\">No workout plans yet</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}