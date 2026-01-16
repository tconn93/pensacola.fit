import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type FormData = z.infer<typeof schema>;

export default function Signup() {
  const router = useRouter();
  const { signUp, loading: authLoading } = useAuth();
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await signUp(data.email, data.password);
      router.replace('/onboard');
    } catch (error: any) {
      console.error('Signup error:', error);
      // TODO: toast
    }
  };

  return (
    <SafeAreaView className=\"flex-1 bg-gray-50 px-6 py-8\">
      <View className=\"flex-1 justify-center max-w-md mx-auto\">
        <Text className=\"text-4xl font-bold text-gray-900 mb-8 text-center\">Create Account</Text>
        <Text className=\"text-lg text-gray-600 mb-6 text-center\">Join Pensacola Fit</Text>
        
        <Controller
          control={form.control}
          name=\"email\"
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <View className=\"mb-4\">
              <TextInput
                className={cn(
                  \"h-14 px-4 border-2 rounded-xl text-lg bg-white\",
                  error ? \"border-red-500\" : \"border-gray-200 focus:border-blue-500\"
                )}
                placeholder=\"Email\"
                value={value}
                onChangeText={onChange}
                keyboardType=\"email-address\"
                autoCapitalize=\"none\"
                autoCorrect={false}
              />
              {error && <Text className=\"text-red-500 text-sm mt-1 ml-1\">{error.message}</Text>}
            </View>
          )}
        />

        <Controller
          control={form.control}
          name=\"password\"
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <View className=\"mb-8\">
              <TextInput
                className={cn(
                  \"h-14 px-4 border-2 rounded-xl text-lg bg-white\",
                  error ? \"border-red-500\" : \"border-gray-200 focus:border-blue-500\"
                )}
                placeholder=\"Password\"
                value={value}
                onChangeText={onChange}
                secureTextEntry
              />
              {error && <Text className=\"text-red-500 text-sm mt-1 ml-1\">{error.message}</Text>}
            </View>
          )}
        />

        <TouchableOpacity
          className=\"h-14 bg-blue-600 rounded-xl items-center justify-center mb-6\"
          onPress={form.handleSubmit(onSubmit)}
          disabled={authLoading}
        >
          {authLoading ? (
            <ActivityIndicator color=\"#ffffff\" />
          ) : (
            <Text className=\"text-xl text-white font-semibold\">Sign Up</Text>
          )}
        </TouchableOpacity>

        <View className=\"flex-row justify-center\">
          <Text className=\"text-gray-600\">Already have an account? </Text>
          <TouchableOpacity onPress={() => router.push('/login')}>
            <Text className=\"text-blue-600 font-semibold\">Sign in</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}