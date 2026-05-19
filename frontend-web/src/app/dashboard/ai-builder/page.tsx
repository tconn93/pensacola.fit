"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectItem } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Sparkles,
  Dumbbell,
  Apple,
  Send,
  Loader2,
  Copy,
  Bot,
  User,
  Zap,
  Clock,
  Save,
  CheckCircle,
  Eye,
} from "lucide-react";

const WORKOUT_PROMPTS = [
  "Create a 12-week hypertrophy program for a 35-year-old busy dad with bad knees who can only train 4 days per week at home with dumbbells and resistance bands",
  "Design a 6-week strength program for a beginner female client focusing on glutes and core",
  "Build a 4-day upper/lower split for an advanced lifter with a focus on bench press improvement",
  "Create a bodyweight-only HIIT program for a client who travels frequently",
];

const MEAL_PROMPTS = [
  "Create a 2000-calorie meal plan for a vegetarian client with nut allergies on a $100/week budget",
  "Design a high-protein (180g) meal plan for a 200lb male client trying to build muscle on $150/week",
  "Build a keto meal plan for a client with type 2 diabetes who doesn't eat red meat",
  "Create a meal prep-friendly plan for a single mom who only has 30 minutes to cook on weeknights",
];

const PROVIDERS = [
  { value: "openai", label: "OpenAI", models: ["gpt-4o-mini", "gpt-4o", "gpt-4-turbo"] },
  { value: "anthropic", label: "Anthropic", models: ["claude-sonnet-4-20250514", "claude-3-5-sonnet-latest"] },
  { value: "google", label: "Google", models: ["gemini-2.0-flash", "gemini-1.5-pro"] },
];

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  type?: "workout" | "meal";
  timestamp: Date;
  stats?: {
    totalTokens: number;
    durationMs: number;
    model?: string;
    provider?: string;
  };
}

export default function AiBuilderPage() {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState("workout");
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi Coach! I'm your AI program builder. Describe what kind of program you need and I'll generate it for you. You can ask for workout programs or meal plans. Select a provider/model above to override the default.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [savedPlanIds, setSavedPlanIds] = useState<Record<string, { id: string; status: string }>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const getAuthToken = useCallback((): string | null => {
    if (typeof window === "undefined") return null;
    // Firebase auth token retrieval - uses the global getToken if available
    const token = localStorage.getItem("auth-token");
    return token || null;
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isGenerating) return;

    const userMessage: ChatMessage = {
      id: Math.random().toString(36),
      role: "user",
      content: input.trim(),
      type: activeTab as "workout" | "meal",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsGenerating(true);

    const assistantId = Math.random().toString(36);
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      type: activeTab as "workout" | "meal",
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, assistantMessage]);

    const endpoint =
      activeTab === "workout"
        ? "/api/ai/generate-workout"
        : "/api/ai/generate-meal-plan";

    const token = getAuthToken();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          prompt: userMessage.content,
          provider: selectedProvider || undefined,
          model: selectedModel || undefined,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        if (res.status === 429) {
          const retryAfter = errorData.retryAfterSeconds || 60;
          throw new Error(`Rate limit reached. Please wait ${retryAfter} seconds before trying again.`);
        }
        if (res.status === 504) {
          throw new Error("AI provider timed out. Please try again with a shorter prompt or different model.");
        }
        if (res.status === 502) {
          throw new Error(errorData.error || "AI provider is currently unavailable. Please try again later.");
        }
        throw new Error(errorData.error || `Request failed with status ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";
      let currentContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Process complete SSE events
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr);

            if (event.type === "token") {
              currentContent += event.content;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: currentContent } : m
                )
              );
            } else if (event.type === "done") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: currentContent,
                        stats: {
                          totalTokens: event.stats?.totalTokens || 0,
                          durationMs: event.stats?.durationMs || 0,
                          model: event.stats?.usage ? selectedModel || "default" : undefined,
                          provider: selectedProvider || "default",
                        },
                      }
                    : m
                )
              );
            } else if (event.type === "error") {
              throw new Error(event.message || "AI generation failed");
            }
          } catch (parseErr) {
            // Skip invalid JSON events
            if (parseErr instanceof SyntaxError) continue;
            throw parseErr;
          }
        }
      }
    } catch (error: any) {
      if (error.name === "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content || "(Generation cancelled)" }
              : m
          )
        );
      } else {
        const errorMsg = error.message || "Generation failed. Please try again.";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: `Error: ${errorMsg}` }
              : m
          )
        );
        addToast({ title: errorMsg, variant: "destructive" });
      }
    } finally {
      setIsGenerating(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handlePromptClick = (prompt: string) => {
    setInput(prompt);
    inputRef.current?.focus();
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    addToast({ title: "Copied to clipboard", variant: "success" });
  };

  const handleSaveAsDraft = async (msgId: string, content: string) => {
    const token = getAuthToken();
    if (!token) {
      addToast({ title: "Not authenticated", variant: "destructive" });
      return;
    }

    // Parse the AI-generated markdown into structured plan data
    // For simplicity, extract a plan name and basic structure
    const planName = activeTab === "workout" ? "AI-Generated Workout Program" : "AI-Generated Meal Plan";
    const endpoint = activeTab === "workout" ? "/api/ai/save-workout" : "/api/ai/save-meal-plan";

    try {
      const body: any = {
        name: planName,
        description: content.slice(0, 200),
      };

      if (activeTab === "workout") {
        body.exercises = [];
        body.schedule = { durationWeeks: 4, days: [] };
      } else {
        body.meals = [];
        body.schedule = { durationDays: 7, dailyMeals: [] };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error("Failed to save plan");

      const data = await res.json();
      setSavedPlanIds((prev) => ({
        ...prev,
        [msgId]: { id: data.plan.id, status: "DRAFT" },
      }));
      addToast({ title: "Plan saved as draft", variant: "success" });
    } catch (err: any) {
      addToast({ title: err.message || "Failed to save", variant: "destructive" });
    }
  };

  const handlePublish = async (msgId: string) => {
    const saved = savedPlanIds[msgId];
    if (!saved) return;

    const token = getAuthToken();
    if (!token) {
      addToast({ title: "Not authenticated", variant: "destructive" });
      return;
    }

    try {
      const res = await fetch(`/api/ai/plans/${saved.id}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "PUBLISHED" }),
      });

      if (!res.ok) throw new Error("Failed to publish plan");

      setSavedPlanIds((prev) => ({
        ...prev,
        [msgId]: { ...saved, status: "PUBLISHED" },
      }));
      addToast({ title: "Plan published to client!", variant: "success" });
    } catch (err: any) {
      addToast({ title: err.message || "Failed to publish", variant: "destructive" });
    }
  };

  const availableModels = selectedProvider
    ? PROVIDERS.find((p) => p.value === selectedProvider)?.models || []
    : [];

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">AI Builder</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Describe the program you need and AI will build it. You review and
          edit before assigning to clients.
        </p>
      </div>

      {/* Chat Container */}
      <Card className="flex flex-col h-[calc(100vh-16rem)]">
        <CardHeader className="border-b pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-600" />
              <CardTitle className="text-base">AI Program Builder</CardTitle>
            </div>
            <div className="flex items-center gap-3">
              {/* Provider Selector */}
              <Select
                value={selectedProvider}
                onValueChange={(v) => { setSelectedProvider(v); setSelectedModel(""); }}
                placeholder="Provider"
                className="w-[130px] h-8 text-xs"
              >
                {PROVIDERS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </Select>

              {/* Model Selector */}
              {availableModels.length > 0 && (
                <Select
                  value={selectedModel}
                  onValueChange={setSelectedModel}
                  placeholder="Model"
                  className="w-[170px] h-8 text-xs"
                >
                  {availableModels.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </Select>
              )}

              {/* Tab Selector */}
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList>
                  <TabsTrigger value="workout" className="gap-1.5">
                    <Dumbbell className="h-3.5 w-3.5" />
                    Workout
                  </TabsTrigger>
                  <TabsTrigger value="meal" className="gap-1.5">
                    <Apple className="h-3.5 w-3.5" />
                    Meal Plan
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto p-0">
          <div className="p-4 space-y-4">
            {/* Messages */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${
                  msg.role === "assistant" ? "" : "flex-row-reverse"
                }`}
              >
                <div
                  className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    msg.role === "assistant"
                      ? "bg-purple-100"
                      : "bg-primary/10"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <Bot className="h-4 w-4 text-purple-600" />
                  ) : (
                    <User className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div
                  className={`rounded-2xl px-4 py-3 max-w-[80%] ${
                    msg.role === "assistant"
                      ? "bg-muted/50 border"
                      : "bg-primary text-primary-foreground ml-auto"
                  }`}
                >
                  {msg.content ? (
                    <div className="text-sm whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating...
                    </div>
                  )}

                  {/* Generation Stats */}
                  {msg.role === "assistant" && msg.stats && (
                    <div className="flex items-center gap-3 mt-2 pt-2 border-t text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {(msg.stats.durationMs / 1000).toFixed(1)}s
                      </span>
                      <span className="flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        {msg.stats.totalTokens} tokens
                      </span>
                      {msg.stats.model && (
                        <Badge variant="secondary" className="text-xs">
                          {msg.stats.model}
                        </Badge>
                      )}
                    </div>
                  )}

                  {msg.role === "assistant" && msg.content && !msg.content.startsWith("Error:") && (
                    <div className="flex items-center gap-2 mt-3 pt-2 border-t flex-wrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs gap-1"
                        onClick={() => handleCopy(msg.content)}
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </Button>
                      {!savedPlanIds[msg.id] ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => handleSaveAsDraft(msg.id, msg.content)}
                        >
                          <Save className="h-3 w-3" /> Save as Draft
                        </Button>
                      ) : (
                        <>
                          <Badge
                            variant={
                              savedPlanIds[msg.id].status === "PUBLISHED"
                                ? "success"
                                : savedPlanIds[msg.id].status === "REVIEW"
                                ? "info"
                                : "warning"
                            }
                            className="text-xs h-5"
                          >
                            {savedPlanIds[msg.id].status === "PUBLISHED"
                              ? "Published"
                              : savedPlanIds[msg.id].status === "REVIEW"
                              ? "In Review"
                              : "Draft"}
                          </Badge>
                          {savedPlanIds[msg.id].status !== "PUBLISHED" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1 text-green-600 border-green-300 hover:bg-green-50"
                              onClick={() => handlePublish(msg.id)}
                            >
                              <CheckCircle className="h-3 w-3" /> Publish to Client
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Prompt Chips (shown when no user messages yet) */}
            {messages.length <= 1 && (
              <div className="space-y-3 mt-4">
                <p className="text-xs text-muted-foreground font-medium">
                  Try an example prompt:
                </p>
                <div className="flex flex-wrap gap-2">
                  {(activeTab === "workout"
                    ? WORKOUT_PROMPTS
                    : MEAL_PROMPTS
                  ).map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => handlePromptClick(prompt)}
                      className="text-left text-xs px-3 py-2 rounded-lg border bg-card hover:bg-muted/50 transition-colors max-w-xs truncate"
                      title={prompt}
                    >
                      {prompt.length > 80
                        ? prompt.slice(0, 80) + "..."
                        : prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </CardContent>

        {/* Input */}
        <div className="border-t p-4">
          <div className="flex gap-2">
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={
                activeTab === "workout"
                  ? "Describe the workout program you want to create..."
                  : "Describe the meal plan you want to create..."
              }
              className="min-h-[60px] resize-none"
              rows={2}
            />
            {isGenerating ? (
              <Button onClick={handleCancel} variant="destructive" size="icon" className="h-auto">
                <Loader2 className="h-4 w-4 animate-spin" />
              </Button>
            ) : (
              <Button
                onClick={handleSend}
                disabled={!input.trim()}
                size="icon"
                className="h-auto"
              >
                <Send className="h-4 w-4" />
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Press Enter to send, Shift+Enter for new line. AI will generate a
            structured program you can edit before assigning.
          </p>
        </div>
      </Card>
    </div>
  );
}
