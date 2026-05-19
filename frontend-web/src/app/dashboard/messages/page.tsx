"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Search, Send, Image, Mic, Video } from "lucide-react";
import { VideoCallModal } from "@/components/video-call-modal";

const CONVERSATIONS = [
  { id: "1", name: "Jane Smith", lastMessage: "Thanks, Coach! That workout was killer.", time: "10:32 AM", unread: 2 },
  { id: "2", name: "John Doe", lastMessage: "Can we adjust the meal plan?", time: "Yesterday", unread: 0 },
  { id: "3", name: "Sarah Lee", lastMessage: "I hit a new PR on deadlifts!", time: "Yesterday", unread: 1 },
  { id: "4", name: "Mike Johnson", lastMessage: "I'll be traveling next week", time: "Mon", unread: 0 },
];

const MOCK_MESSAGES = [
  { id: "m1", sender: "Jane Smith", content: "Hey Coach! Just finished today's workout. Those Bulgarian split squats were brutal!", time: "10:28 AM", type: "TEXT" as const },
  { id: "m2", sender: "Coach", content: "Great job! How did your knees feel during them?", time: "10:30 AM", type: "TEXT" as const },
  { id: "m3", sender: "Jane Smith", content: "Actually really good! The modifications you suggested helped a lot. No pain at all.", time: "10:31 AM", type: "TEXT" as const },
  { id: "m4", sender: "Coach", content: "That's what I like to hear. Keep it up. Want me to add a bit more volume next week?", time: "10:32 AM", type: "TEXT" as const },
  { id: "m5", sender: "Coach", content: "https://meet.jit.si/pensacola-fit-demo", time: "10:33 AM", type: "VIDEO_CALL" as const, videoRoomUrl: "https://meet.jit.si/pensacola-fit-demo" },
];

export default function MessagesPage() {
  const [selectedChat, setSelectedChat] = useState<string | null>("1");
  const [newMessage, setNewMessage] = useState("");
  const [videoCallRoomUrl, setVideoCallRoomUrl] = useState<string | null>(null);

  const handleStartVideoCall = async () => {
    // In production: POST /api/video/rooms { conversationId: selectedChat }
    // For now, generate a mock room URL
    const roomName = `pensacola-fit-${crypto.randomUUID()}`;
    const roomUrl = `https://meet.jit.si/${roomName}`;
    setVideoCallRoomUrl(roomUrl);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Chat with your clients
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-14rem)]">
        {/* Conversation List */}
        <div className="lg:col-span-1 border rounded-xl bg-card flex flex-col">
          <div className="p-4 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input placeholder="Search conversations..." className="pl-9" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {CONVERSATIONS.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setSelectedChat(conv.id)}
                className={`w-full text-left p-4 hover:bg-muted/50 transition-colors border-b ${
                  selectedChat === conv.id ? "bg-muted/80 border-l-2 border-l-primary" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <Avatar fallback={conv.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold truncate">{conv.name}</p>
                      <span className="text-xs text-muted-foreground flex-shrink-0">{conv.time}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{conv.lastMessage}</p>
                  </div>
                  {conv.unread > 0 && (
                    <Badge variant="default" className="h-5 w-5 flex items-center justify-center p-0 text-xs rounded-full">
                      {conv.unread}
                    </Badge>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Chat Window */}
        <div className="lg:col-span-2 border rounded-xl bg-card flex flex-col">
          {selectedChat ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar
                    fallback={CONVERSATIONS.find((c) => c.id === selectedChat)?.name ?? ""}
                    size="sm"
                  />
                  <div>
                    <p className="font-semibold text-sm">
                      {CONVERSATIONS.find((c) => c.id === selectedChat)?.name}
                    </p>
                    <p className="text-xs text-emerald-500">Online</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleStartVideoCall}
                  title="Start video call"
                >
                  <Video className="h-5 w-5 text-muted-foreground" />
                </Button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {MOCK_MESSAGES.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender === "Coach" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-sm ${
                        msg.sender === "Coach"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      {msg.type === "VIDEO_CALL" ? (
                        <div className="flex items-center gap-2">
                          <span>📹 Video call started —</span>
                          <button
                            onClick={() => setVideoCallRoomUrl(msg.videoRoomUrl ?? null)}
                            className="underline font-semibold"
                          >
                            Join Call
                          </button>
                        </div>
                      ) : (
                        <p>{msg.content}</p>
                      )}
                      <p className="text-[10px] opacity-60 mt-1">{msg.time}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Input */}
              <div className="p-4 border-t">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="flex-shrink-0">
                    <Image className="h-5 w-5 text-muted-foreground" />
                  </Button>
                  <Textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="min-h-[44px] resize-none"
                    rows={1}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (newMessage.trim()) {
                          // In production: send message
                          setNewMessage("");
                        }
                      }
                    }}
                  />
                  <Button variant="ghost" size="icon" className="flex-shrink-0">
                    <Mic className="h-5 w-5 text-muted-foreground" />
                  </Button>
                  <Button size="icon" className="flex-shrink-0">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <p>Select a conversation to start messaging</p>
            </div>
          )}
        </div>
      </div>

      <VideoCallModal
        roomUrl={videoCallRoomUrl}
        onClose={() => setVideoCallRoomUrl(null)}
      />
    </div>
  );
}
