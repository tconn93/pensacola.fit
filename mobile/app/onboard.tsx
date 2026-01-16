import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth-context';
import * as Constants from 'expo-constants';
import { cn } from '@/lib/utils';

const API_URL = Constants.expoConfig?.extra?.apiUrl ?? 'http://localhost:3001';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  height: z.coerce.number().min(100, 'Height min 100cm').max(250, 'Height max 250cm'),
  weight: z.coerce.number().min(30, 'Weight min 30kg').max(500, 'Weight max 500kg'),
  goals: z.string().min(10, 'Goals at least 10 chars'),
});

type FormData = z.infer<typeof schema>;

export default function Onboard() {
  const router = useRouter();
  const { token, loading: authLoading } = useAuth();
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    if (!token) return;
    try {
      const response = await fetch(`${API_URL}/api/users/onboard`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error('Onboarding failed');
      }
      router.replace('/(tabs)');
    } catch (error: any) {
      console.error('Onboard error:', error);
      // TODO: toast
    }
  };

  if (authLoading) {
    return (
      <SafeAreaView className=\"flex-1 bg-gray-50 justify-center items-center\">
        <ActivityIndicator size=\"large\" color=\"#3b82f6\" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className=\"flex-1 bg-gray-50\">
      <ScrollView className=\"flex-1 px-6 py-8\" contentContainerStyle={{ paddingBottom: 32 }}>
        <View className=\"flex-1 justify-center max-w-md mx-auto pb-20\">
          <Text className=\"text-4xl font-bold text-gray-900 mb-8 text-center\">Tell us about you</Text>
          <Text className=\"text-lg text-gray-600 mb-8 text-center\">Complete your profile</Text>
          
          <Controller
            control={form.control}
            name=\"name\"
            render={({ field: { onChange, value }, fieldState: { error } }) => (
              <View className=\"mb-6\">
                <TextInput
                  className={cn(
                    \"h-14 px-4 border-2 rounded-xl text-lg bg-white\",
                    error ? \"border-red-500\" : \"border-gray-200 focus:border-blue-500\"
                  )}
                  placeholder=\"Full Name\"
                  value={value}
                  onChangeText={onChange}
                />
                {error && <Text className=\"text-red-500 text-sm mt-1 ml-1\">{error.message}</Text>}
              </View>
            )}
          />

          <View className=\"flex-row space-x-4 mb-6\">
            <Controller
              control={form.control}
              name=\"height\"
              render={({ field: { onChange, value }, fieldState: { error } }) => (
                <View className=\"flex-1\">
                  <TextInput
                    className={cn(
                      \"h-14 px-4 border-2 rounded-xl text-lg bg-white\",
                      error ? \"border-red-500\" : \"border-gray-200 focus:border-blue-500\"
                    )}
                    placeholder=\"Height (cm)\"
                    value={value?.toString()}
                    onChangeText={onChange}
                    keyboardType=\"numeric\"
                  />
                  {error && <Text className=\"text-red-500 text-sm mt-1 ml-1\">{error.message}</Text>}
                </View>
              )}
            />
            <Controller
              control={form.control}
              name=\"weight\"
              render={({ field: { onChange, value }, fieldState: { error } }) => (
                <View className=\"flex-1\">
                  <TextInput
                    className={cn(
                      \"h-14 px-4 border-2 rounded-xl text-lg bg-white\",
                      error ? \"border-red-500\" : \"border-gray-200 focus:border-blue-500\"
                    )}
                    placeholder=\"Weight (kg)\"
                    value={value?.toString()}
                    onChangeText={onChange}
                    keyboardType=\"numeric\"
                  />
                  {error && <Text className=\"text-red-500 text-sm mt-1 ml-1\">{error.message}</Text>}
                </View>
              )}
            />
          </View>

          <Controller
            control={form.control}
            name=\"goals\"
            render={({ field: { onChange, value }, fieldState: { error } }) => (
              <View className=\"mb-8\">
                <TextInput
                  className={cn(
                    \"h-28 px-4 border-2 rounded-xl text-lg bg-white py-3\",
                    error ? \"border-red-500\" : \"border-gray-200 focus:border-blue-500\"
                  )}
                  placeholder=\"Your fitness goals...\"
                  value={value}
                  onChangeText={onChange}
                  multiline
                  numberOfLines={4}
                />
                {error && <Text className=\"text-red-500 text-sm mt-1 ml-1\">{error.message}</Text>}
              </View>
            )}
          />

          <TouchableOpacity
            className=\"h-14 bg-blue-600 rounded-xl items-center justify-center\"
            onPress={form.handleSubmit(onSubmit)}
            disabled={authLoading}
          >
            {authLoading ? (
              <ActivityIndicator color=\"#ffffff\" />
            ) : (
              <Text className=\"text-xl text-white font-semibold\">Get Started</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}