import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "@/lib/theme";
import { Button } from "@/components/ui/Button";

interface WelcomeVideoModalProps {
  visible: boolean;
  videoUrl: string;
  onComplete: () => void;
}

function isYouTubeUrl(url: string): string | null {
  // Extract YouTube video ID from various URL formats
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([^&]+)/,
    /(?:youtu\.be\/)([^?]+)/,
    /(?:youtube\.com\/embed\/)([^?]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function getYouTubeThumbnail(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export default function WelcomeVideoModal({
  visible,
  videoUrl,
  onComplete,
}: WelcomeVideoModalProps) {
  const { branding } = useTheme();
  const [loading, setLoading] = useState(false);

  const youtubeId = isYouTubeUrl(videoUrl);
  const thumbnailUrl = youtubeId ? getYouTubeThumbnail(youtubeId) : null;

  const handleWatch = useCallback(async () => {
    setLoading(true);
    try {
      const url = youtubeId
        ? `https://www.youtube.com/watch?v=${youtubeId}`
        : videoUrl;
      await Linking.openURL(url);
    } catch (err) {
      // Fallback: try in-app browser
      try {
        await Linking.openURL(videoUrl);
      } catch {
        // Silently fail - user can still skip
      }
    } finally {
      setLoading(false);
    }
  }, [videoUrl, youtubeId]);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
    >
      <SafeAreaView className="flex-1 bg-white">
        {/* Header */}
        <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-100">
          <Text className="text-lg font-bold text-gray-900">
            Welcome to {branding.appName}
          </Text>
          <TouchableOpacity
            onPress={onComplete}
            className="px-3 py-2"
          >
            <Text className="text-base text-gray-500 font-semibold">Skip</Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View className="flex-1 justify-center items-center px-5">
          <Ionicons
            name="play-circle"
            size={80}
            color={branding.primaryColor}
          />
          <Text className="text-2xl font-bold text-gray-900 mt-6 text-center">
            Getting Started
          </Text>
          <Text className="text-base text-gray-600 mt-3 text-center leading-6">
            Watch this quick welcome video to get familiar with your new training
            experience.
          </Text>

          {/* YouTube thumbnail preview */}
          {thumbnailUrl && (
            <View className="mt-6 w-full aspect-video bg-gray-100 rounded-2xl overflow-hidden">
              <TouchableOpacity
                onPress={handleWatch}
                className="flex-1 justify-center items-center"
              >
                <View className="absolute inset-0">
                  <Ionicons name="image" size={48} color="#d1d5db" style={{ position: "absolute", top: "50%", left: "50%", marginLeft: -24, marginTop: -24 }} />
                </View>
                <View className="absolute inset-0 bg-black/10 flex items-center justify-center">
                  <View className="h-16 w-16 rounded-full bg-black/60 items-center justify-center">
                    <Ionicons name="play" size={32} color="white" style={{ marginLeft: 4 }} />
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          )}

          {/* Watch button */}
          {!youtubeId && videoUrl && (
            <Button
              onPress={handleWatch}
              loading={loading}
              className="mt-6 w-full max-w-xs"
              size="lg"
            >
              Watch Welcome Video
            </Button>
          )}

          {youtubeId && (
            <Button
              onPress={handleWatch}
              loading={loading}
              className="mt-6 w-full max-w-xs"
              size="lg"
            >
              Open in YouTube
            </Button>
          )}
        </View>

        {/* Footer */}
        <View className="px-5 py-6 border-t border-gray-100">
          <Button
            onPress={onComplete}
            variant="outline"
            size="lg"
            className="w-full"
          >
            Done - Take Me to the App
          </Button>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
