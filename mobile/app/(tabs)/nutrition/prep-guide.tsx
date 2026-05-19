import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import {
  useTodayPrepGuide,
  useTogglePrepTask,
  useCompletePrepGuide,
} from "@/lib/use-prep-guide";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PrepTask } from "@/components/nutrition/PrepTask";
import { CelebrationAnimation } from "@/components/ui/CelebrationAnimation";

export default function MorningPrepGuide() {
  const { branding } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const todayPrep = useTodayPrepGuide();
  const toggleTask = useTogglePrepTask();
  const completePrep = useCompletePrepGuide();

  const onRefresh = async () => {
    setRefreshing(true);
    await todayPrep.refetch();
    setRefreshing(false);
  };

  const allTasks = useMemo(() => {
    if (!todayPrep.data?.prepTasks) return [];
    return todayPrep.data.prepTasks.flatMap((prep) =>
      prep.tasks.map((t, tIdx) => ({
        ...t,
        prepId: prep.id,
        taskIndex: tIdx,
        mealType: prep.mealType,
        date: prep.date,
        isComplete: prep.isComplete,
      }))
    );
  }, [todayPrep.data]);

  const completedTasks = allTasks.filter((t) => t.completed).length;
  const totalTasks = allTasks.length;
  const allComplete = totalTasks > 0 && completedTasks === totalTasks;

  const handleToggle = (prepId: string, taskIndex: number, currentCompleted: boolean) => {
    toggleTask.mutate({ prepId, taskIndex, completed: !currentCompleted });
  };

  const handleCompleteAll = async () => {
    if (!allTasks.length) return;
    // Complete all prep tasks for today
    const uniquePrepIds = [...new Set(allTasks.map((t) => t.prepId))];
    try {
      for (const prepId of uniquePrepIds) {
        await completePrep.mutateAsync(prepId);
      }
      setShowCelebration(true);
    } catch {
      // silently fail
    }
  };

  if (todayPrep.isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 justify-center items-center">
        <ActivityIndicator size="large" color={branding.primaryColor} />
      </SafeAreaView>
    );
  }

  // Mock data for demo when no data
  const demoMode = allTasks.length === 0;
  const demoTasks = demoMode
    ? [
        {
          description: "Take chicken breasts out of the freezer to thaw",
          timeOfDay: "morning",
          completed: false,
          prepAdvice: "Place in fridge for slow, safe thawing",
          timeEstimate: "2 min",
          prepId: "demo",
          taskIndex: 0,
          mealType: "dinner",
          date: new Date().toISOString(),
          isComplete: false,
        },
        {
          description: "Chop bell peppers and onion, store in fridge container",
          timeOfDay: "morning",
          completed: false,
          prepAdvice: "Store in airtight container with paper towel to absorb moisture",
          timeEstimate: "8 min",
          prepId: "demo",
          taskIndex: 1,
          mealType: "dinner",
          date: new Date().toISOString(),
          isComplete: false,
        },
        {
          description: "Marinate chicken in the bag from door shelf",
          timeOfDay: "morning",
          completed: false,
          prepAdvice: "Add olive oil, lemon juice, and herbs — 5 min hands-on",
          timeEstimate: "5 min",
          prepId: "demo",
          taskIndex: 2,
          mealType: "dinner",
          date: new Date().toISOString(),
          isComplete: false,
        },
        {
          description: "Pre-cook quinoa for lunch bowls",
          timeOfDay: "morning",
          completed: false,
          prepAdvice: "Cook in broth instead of water for extra flavor",
          timeEstimate: "15 min",
          prepId: "demo",
          taskIndex: 3,
          mealType: "lunch",
          date: new Date().toISOString(),
          isComplete: false,
        },
      ]
    : [];

  const displayTasks = demoMode ? demoTasks : allTasks;

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <CelebrationAnimation
        visible={showCelebration}
        message="You're a Prep Pro!"
        subMessage="All morning prep done. Dinner will be easy tonight."
        onComplete={() => setShowCelebration(false)}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={branding.primaryColor}
          />
        }
      >
        {/* Hero */}
        <View
          className="mx-5 mt-4 rounded-2xl p-6"
          style={{ backgroundColor: branding.primaryColor + "15" }}
        >
          <View className="flex-row items-center mb-3">
            <Ionicons name="sunny" size={32} color="#f59e0b" />
            <Text className="text-2xl font-bold text-gray-900 ml-3">
              Morning Prep Guide
            </Text>
          </View>
          <Text className="text-base text-gray-600 leading-relaxed">
            Do these small tasks now so dinner feels effortless tonight.{" "}
            <Text className="font-semibold text-gray-800">
              Future you will thank present you.
            </Text>
          </Text>
          <View className="flex-row items-center mt-3 space-x-2">
            <Ionicons name="timer-outline" size={16} color={branding.primaryColor} />
            <Text className="text-sm text-primary font-semibold">
              ~{displayTasks.reduce((sum, t) => {
                const mins = parseInt(t.timeEstimate || "0");
                return sum + (isNaN(mins) ? 0 : mins);
              }, 0)} min total
            </Text>
          </View>
        </View>

        {/* Progress */}
        <View className="px-5 mt-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-base font-bold text-gray-800">
              {allComplete
                ? "All done for today!"
                : `${completedTasks} of ${displayTasks.length} tasks complete`}
            </Text>
            {allComplete && (
              <Ionicons name="checkmark-circle" size={24} color="#22c55e" />
            )}
          </View>
          <ProgressBar
            progress={displayTasks.length > 0 ? completedTasks / displayTasks.length : 0}
            color={branding.secondaryColor}
            height={8}
          />
        </View>

        {/* Prep Tasks */}
        <View className="px-5 mt-5">
          {demoMode && (
            <View className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-4 flex-row items-start">
              <Ionicons name="information-circle" size={20} color="#1a73e8" />
              <Text className="ml-2 text-sm text-blue-700 flex-1">
                This is a demo of the morning prep guide. Your coach will fill this with real tasks from your meal plan.
              </Text>
            </View>
          )}

          <Text className="text-lg font-bold text-gray-800 mb-3">
            {demoMode ? "Today's Prep Tasks (Demo)" : "Today's Prep Tasks"}
          </Text>

          {displayTasks.map((task, idx) => (
            <PrepTask
              key={`${task.prepId}-${task.taskIndex}`}
              description={task.description}
              timeEstimate={task.timeEstimate || task.timeOfDay}
              prepAdvice={task.prepAdvice}
              completed={task.completed}
              index={idx}
              onToggle={() => handleToggle(task.prepId, task.taskIndex, task.completed)}
            />
          ))}
        </View>

        {/* Complete All Button */}
        {!allComplete && displayTasks.length > 0 && (
          <View className="px-5 mt-6">
            <TouchableOpacity
              onPress={handleCompleteAll}
              className="bg-green-500 rounded-xl py-4 items-center flex-row justify-center"
            >
              <Ionicons name="checkmark-done" size={24} color="white" />
              <Text className="text-white font-bold text-lg ml-2">
                I Did It All!
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Why This Matters */}
        <View className="px-5 mt-8">
          <Card>
            <View className="flex-row items-start">
              <Ionicons name="bulb" size={24} color="#f59e0b" />
              <View className="ml-3 flex-1">
                <Text className="text-base font-bold text-gray-800">
                  Why morning prep works
                </Text>
                <Text className="text-gray-600 mt-1 leading-relaxed">
                  The #1 reason people order takeout on busy weeknights? No plan and no prep. These 10-15 minutes in the morning save you 45+ minutes of stress after work. You've already done the hard part.
                </Text>
              </View>
            </View>
          </Card>
        </View>

        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
}
