import { Tabs } from 'expo-router/tabs';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function TabLayout() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return null;
  }

  return (
    <Tabs>
      <Tabs.Screen
        name=\"index\"
        options={{
          title: 'Workouts',
          tabBarIcon: ({ color, size }) => <Ionicons name=\"barbell-outline\" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name=\"nutrition\"
        options={{
          title: 'Nutrition',
          tabBarIcon: ({ color, size }) => <Ionicons name=\"nutrition-outline\" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}