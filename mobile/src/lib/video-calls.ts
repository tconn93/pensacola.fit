/**
 * Video call utilities for Pensacola.Fit mobile app.
 * Uses Jitsi Meet (free, open-source, no API keys) for video calls.
 * Opens Jitsi Meet URLs in the device browser via expo-web-browser.
 */
import * as WebBrowser from "expo-web-browser";
import { apiFetch } from "./api-client";

interface CreateRoomResponse {
  roomUrl: string;
  roomName: string;
  createdAt: string;
}

/**
 * Creates a new video call room on the backend.
 * Returns the Jitsi Meet room URL.
 */
export async function createVideoRoom(
  token: string,
  opts?: { conversationId?: string; calendarEventId?: string; title?: string }
): Promise<string> {
  const data = await apiFetch<CreateRoomResponse>("/api/video/rooms", token, {
    method: "POST",
    body: JSON.stringify({
      conversationId: opts?.conversationId,
      calendarEventId: opts?.calendarEventId,
      title: opts?.title,
    }),
  });
  return data.roomUrl;
}

/**
 * Opens a Jitsi Meet room URL in the device's browser.
 */
export async function joinVideoCall(roomUrl: string): Promise<void> {
  await WebBrowser.openBrowserAsync(roomUrl);
}
