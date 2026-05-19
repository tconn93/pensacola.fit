import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as ImagePicker from "expo-image-picker";
import { useTheme } from "@/lib/theme";
import { useWorkoutSession, useLogExerciseSet, useCompleteWorkoutSession } from "@/lib/use-workouts";
import { useAuth } from "@/lib/auth-context";
import { getApiUrl } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SetRow } from "@/components/workout/SetRow";
import { RestTimer } from "@/components/workout/RestTimer";
import { CelebrationAnimation } from "@/components/ui/CelebrationAnimation";

export default function WorkoutLogging() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const { branding } = useTheme();

  const session = useWorkoutSession(sessionId!);
  const logSet = useLogExerciseSet();
  const completeSession = useCompleteWorkoutSession();

  const [activeExercise, setActiveExercise] = useState(0);
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [restSeconds, setRestSeconds] = useState(90);
  const [notes, setNotes] = useState("");
  const [showCelebration, setShowCelebration] = useState(false);
  const [startTime] = useState(Date.now());
  const [showNotes, setShowNotes] = useState(false);
  const [uploadedVideos, setUploadedVideos] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const { token } = useAuth();

  const handleRecordVideo = useCallback(async () => {
    try {
      // Request camera permissions
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission Required", "Camera permission is needed to record form-check videos.");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        videoMaxDuration: 60,
        quality: 0.7,
        allowsEditing: true,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const video = result.assets[0];
      setIsUploading(true);

      // Upload to backend
      const formData = new FormData();
      formData.append("photo", {
        uri: video.uri,
        type: "video/mp4",
        name: `form-check-${Date.now()}.mp4`,
      } as any);

      const apiUrl = getApiUrl();
      const response = await fetch(
        `${apiUrl}/api/workouts/sessions/${sessionId}/photos`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.status}`);
      }

      const data = await response.json();
      setUploadedVideos((prev) => [...prev, data.photoUrl]);
      Alert.alert("Uploaded", "Form-check video uploaded successfully!");
    } catch (err: any) {
      console.warn("[FormCheckUpload]", err);
      Alert.alert("Upload Failed", err.message || "Could not upload video. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }, [sessionId, token]);
    (exerciseIndex: number, reps: number, weight?: number) => {
      if (!session.data?.session) return;

      const existing = session.data.session.completedExercises.find(
        (e) => e.exerciseIndex === exerciseIndex
      );
      const existingSets = existing?.setsCompleted || [];

      logSet.mutate({
        sessionId: sessionId!,
        exerciseIndex,
        setsCompleted: [...existingSets, { reps, weight }],
      });

      // Show rest timer after logging a set
      const exercise = session.data.session.plan?.exercises[exerciseIndex];
      if (exercise?.rest) {
        setRestSeconds(exercise.rest);
        setShowRestTimer(true);
      }
    },
    [sessionId, session.data, logSet]
  );

  const handleComplete = async () => {
    const duration = Math.round((Date.now() - startTime) / 60000);
    try {
      await completeSession.mutateAsync({
        sessionId: sessionId!,
        duration,
        rpe: 7,
        notes: notes || undefined,
      });
      setShowCelebration(true);
    } catch (err) {
      Alert.alert("Error", "Failed to complete workout. Please try again.");
    }
  };

  if (session.isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 justify-center items-center">
        <ActivityIndicator size="large" color={branding.primaryColor} />
      </SafeAreaView>
    );
  }

  if (!session.data?.session) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 justify-center items-center p-8">
        <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
        <Text className="text-xl font-bold text-red-500 mt-4">Session Not Found</Text>
        <Button onPress={() => router.back()} className="mt-6">
          Go Back
        </Button>
      </SafeAreaView>
    );
  }

  const s = session.data.session;
  const exercises = s.plan?.exercises || [];

  if (showRestTimer) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 justify-center p-5">
        <Text className="text-xl font-bold text-gray-800 text-center mb-6">
          Rest Time
        </Text>
        <RestTimer
          seconds={restSeconds}
          onComplete={() => setShowRestTimer(false)}
          onSkip={() => setShowRestTimer(false)}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
      <CelebrationAnimation
        visible={showCelebration}
        message="Workout Complete!"
        subMessage="Great effort today. Keep crushing it!"
        onComplete={() => router.replace("/(tabs)/workouts")}
      />

      {/* Exercise Navigation */}
      <ScrollView
        horizontal
        className="px-5 py-3 bg-white border-b border-gray-200"
        showsHorizontalScrollIndicator={false}
      >
        {exercises.map((exercise, idx) => {
          const isCompleted = s.completedExercises.some(
            (e) => e.exerciseIndex === idx && e.setsCompleted.length >= exercise.sets
          );
          const isActive = idx === activeExercise;

          return (
            <TouchableOpacity
              key={idx}
              onPress={() => setActiveExercise(idx)}
              className={`mr-3 px-4 py-2 rounded-full ${
                isActive
                  ? "bg-primary"
                  : isCompleted
                  ? "bg-green-100"
                  : "bg-gray-100"
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  isActive
                    ? "text-white"
                    : isCompleted
                    ? "text-green-700"
                    : "text-gray-600"
                }`}
                numberOfLines={1}
              >
                {exercise.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        {/* Current Exercise */}
        {exercises[activeExercise] && (
          <View>
            <Card>
              <Text className="text-2xl font-bold text-gray-900">
                {exercises[activeExercise].name}
              </Text>
              <View className="flex-row items-center mt-2 space-x-4">
                <View className="flex-row items-center">
                  <Ionicons name="repeat-outline" size={16} color="#6b7280" />
                  <Text className="ml-1 text-sm text-gray-600">
                    {exercises[activeExercise].sets} sets
                  </Text>
                </View>
                <View className="flex-row items-center">
                  <Ionicons name="barbell-outline" size={16} color="#6b7280" />
                  <Text className="ml-1 text-sm text-gray-600">
                    {exercises[activeExercise].reps} reps
                  </Text>
                </View>
                {exercises[activeExercise].rest && (
                  <View className="flex-row items-center">
                    <Ionicons name="timer-outline" size={16} color="#6b7280" />
                    <Text className="ml-1 text-sm text-gray-600">
                      {exercises[activeExercise].rest}s rest
                    </Text>
                  </View>
                )}
              </View>
              {exercises[activeExercise].videoUrl && (
                <TouchableOpacity className="flex-row items-center mt-3 bg-blue-50 rounded-lg p-3">
                  <Ionicons name="play-circle" size={24} color="#1a73e8" />
                  <Text className="ml-2 text-blue-600 font-semibold">
                    Watch Demo
                  </Text>
                </TouchableOpacity>
              )}
            </Card>

            {/* Sets */}
            <View className="mt-4">
              <Text className="text-base font-semibold text-gray-700 mb-2">
                Sets
              </Text>
              {Array.from({ length: exercises[activeExercise].sets }).map(
                (_, setIdx) => {
                  const completed = s.completedExercises.find(
                    (e) => e.exerciseIndex === activeExercise
                  );
                  const prev = completed?.setsCompleted?.[setIdx];

                  return (
                    <SetRow
                      key={setIdx}
                      setNumber={setIdx + 1}
                      previousReps={prev?.reps}
                      previousWeight={prev?.weight}
                      onLog={(reps, weight) =>
                        handleLogSet(activeExercise, reps, weight)
                      }
                    />
                  );
                }
              )}
            </View>
          </View>
        )}

        {/* Notes Toggle */}
        <TouchableOpacity
          onPress={() => setShowNotes(!showNotes)}
          className="flex-row items-center mt-6"
        >
          <Ionicons
            name={showNotes ? "chevron-down" : "chevron-forward"}
            size={20}
            color="#6b7280"
          />
          <Text className="ml-1 text-base font-semibold text-gray-700">
            Session Notes
          </Text>
        </TouchableOpacity>
        {showNotes && (
          <View className="mt-2">
            <TextInput
              className="bg-white border border-gray-200 rounded-xl p-4 text-base min-h-[100px]"
              placeholder="How did the workout feel? Any adjustments?"
              placeholderTextColor="#9ca3af"
              multiline
              value={notes}
              onChangeText={setNotes}
              textAlignVertical="top"
            />
          </View>
        )}

        {/* Form Check Video Upload */}
        <View className="mt-4">
          <TouchableOpacity
            className={`flex-row items-center bg-white border border-dashed rounded-xl p-4 justify-center ${
              isUploading ? "border-primary bg-primary/5" : "border-gray-300"
            }`}
            onPress={handleRecordVideo}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color={branding.primaryColor} />
            ) : (
              <Ionicons name="videocam-outline" size={24} color="#6b7280" />
            )}
            <Text className={`ml-2 text-base ${isUploading ? "text-primary" : "text-gray-600"}`}>
              {isUploading ? "Uploading..." : "Record Form Check Video (60s max)"}
            </Text>
          </TouchableOpacity>

          {/* Upload progress / thumbnail previews */}
          {uploadedVideos.length > 0 && (
            <View className="mt-3 space-y-2">
              <Text className="text-sm font-medium text-gray-600">
                Uploaded Videos ({uploadedVideos.length})
              </Text>
              {uploadedVideos.map((url, idx) => (
                <View
                  key={idx}
                  className="flex-row items-center bg-green-50 rounded-lg p-3 border border-green-200"
                >
                  <Ionicons name="checkmark-circle" size={20} color="#22c55e" />
                  <Text className="ml-2 text-sm text-green-700 font-medium">
                    Video {idx + 1}
                  </Text>
                  <View className="flex-1" />
                  <Ionicons name="videocam" size={16} color="#86efac" />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom: Complete Button */}
      <View className="px-5 py-4 bg-white border-t border-gray-200">
        <Button onPress={handleComplete} loading={completeSession.isPending} size="lg" className="w-full">
          Complete Workout
        </Button>
      </View>
    </SafeAreaView>
  );
}
