import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as ImagePicker from "expo-image-picker";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme";
import { apiFetch } from "@/lib/api-client";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

// ── Types ──
interface FieldDefinition {
  id: string;
  type: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  min?: number;
  max?: number;
  unit?: string;
  order: number;
}

interface AssessmentTemplate {
  id: string;
  coachId: string | null;
  name: string;
  description: string | null;
  fields: FieldDefinition[];
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AssessmentResponse {
  id: string;
  templateId: string;
  clientId: string;
  coachId: string;
  responses: Record<string, unknown>;
  submittedAt: string;
  reviewedAt: string | null;
  coachNotes: string | null;
  template?: { name: string; fields: FieldDefinition[] };
}

// ── Helpers ──
function sortFields(fields: FieldDefinition[]): FieldDefinition[] {
  return [...fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export default function AssessmentsScreen() {
  const { branding } = useTheme();
  const { user, token } = useAuth();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<AssessmentTemplate | null>(null);
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [photoUris, setPhotoUris] = useState<Record<string, string>>({});

  // Fetch templates
  const {
    data: templates,
    isLoading: templatesLoading,
    refetch: refetchTemplates,
  } = useQuery<AssessmentTemplate[]>({
    queryKey: ["assessments", "templates"],
    queryFn: () => apiFetch("/api/assessments/templates", token),
  });

  // Fetch user's submitted responses
  const {
    data: myResponses,
    isLoading: responsesLoading,
    refetch: refetchResponses,
  } = useQuery<AssessmentResponse[]>({
    queryKey: ["assessments", "my-responses"],
    queryFn: async () => {
      if (!user?.uid) return [];
      // Need to find the local user ID first
      const me = await apiFetch<{ id: string }>("/api/me", token);
      return apiFetch(`/api/assessments/responses/client/${me.id}`, token);
    },
  });

  const submitMutation = useMutation({
    mutationFn: async ({ templateId, responses }: { templateId: string; responses: Record<string, unknown> }) => {
      return apiFetch(`/api/assessments/templates/${templateId}/submit`, token, {
        method: "POST",
        body: JSON.stringify({ responses }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", "my-responses"] });
      setSelectedTemplate(null);
      setFormValues({});
      setPhotoUris({});
      Alert.alert("Submitted", "Your assessment has been submitted.");
    },
    onError: () => {
      Alert.alert("Error", "Failed to submit. Please try again.");
    },
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchTemplates(), refetchResponses()]);
    setRefreshing(false);
  };

  const handlePickImage = useCallback(async (fieldId: string) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Camera roll access is needed for photos.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.[0]) {
      setPhotoUris((prev) => ({ ...prev, [fieldId]: result.assets![0].uri }));
      setFormValues((prev) => ({ ...prev, [fieldId]: result.assets![0].uri }));
    }
  }, []);

  const handleStartForm = (template: AssessmentTemplate) => {
    setSelectedTemplate(template);
    const initial: Record<string, unknown> = {};
    for (const field of template.fields ?? []) {
      if (field.type === "checkboxes") {
        initial[field.id] = [];
      } else if (field.type === "scale") {
        initial[field.id] = field.min ?? 1;
      } else if (field.type === "yes_no") {
        initial[field.id] = false;
      } else {
        initial[field.id] = "";
      }
    }
    setFormValues(initial);
    setPhotoUris({});
  };

  const handleSubmit = () => {
    if (!selectedTemplate) return;

    // Validate required fields
    for (const field of selectedTemplate.fields ?? []) {
      if (field.required) {
        const value = formValues[field.id];
        if (value === "" || value === undefined || value === null) {
          Alert.alert("Missing field", `"${field.label}" is required.`);
          return;
        }
        if (field.type === "checkboxes" && Array.isArray(value) && value.length === 0) {
          Alert.alert("Missing field", `"${field.label}" requires at least one selection.`);
          return;
        }
      }
    }

    submitMutation.mutate({
      templateId: selectedTemplate.id,
      responses: formValues,
    });
  };

  // Check if a template has been submitted
  const submittedTemplateIds = new Set(
    (myResponses ?? []).map((r) => r.templateId)
  );

  const pendingTemplates = (templates ?? []).filter(
    (t) => !submittedTemplateIds.has(t.id)
  );

  const completedResponses = (myResponses ?? []).filter(
    (r) => submittedTemplateIds.has(r.templateId)
  );

  // ── Form Renderer ──
  if (selectedTemplate) {
    const sortedFields = sortFields(selectedTemplate.fields ?? []);

    return (
      <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View className="bg-white px-5 pt-4 pb-3 border-b border-gray-200">
            <View className="flex-row items-center mb-2">
              <TouchableOpacity
                onPress={() => setSelectedTemplate(null)}
                className="mr-3"
              >
                <Ionicons name="arrow-back" size={24} color={branding.primaryColor} />
              </TouchableOpacity>
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-900">
                  {selectedTemplate.name}
                </Text>
                {selectedTemplate.description && (
                  <Text className="text-sm text-gray-500 mt-0.5">
                    {selectedTemplate.description}
                  </Text>
                )}
              </View>
            </View>
          </View>

          {/* Fields */}
          <View className="px-5 pt-4 space-y-1">
            {sortedFields.map((field) => (
              <Card key={field.id} className="mb-3">
                <Text className="text-sm font-semibold text-gray-800 mb-2">
                  {field.label}
                  {field.required && <Text className="text-red-500"> *</Text>}
                </Text>

                {/* Text / Email / Phone */}
                {(field.type === "text" || field.type === "email" || field.type === "phone") && (
                  <Input
                    value={(formValues[field.id] as string) ?? ""}
                    onChangeText={(v) => setFormValues((prev) => ({ ...prev, [field.id]: v }))}
                    placeholder={field.placeholder ?? ""}
                    keyboardType={field.type === "email" ? "email-address" : field.type === "phone" ? "phone-pad" : "default"}
                  />
                )}

                {/* Textarea */}
                {field.type === "textarea" && (
                  <Input
                    value={(formValues[field.id] as string) ?? ""}
                    onChangeText={(v) => setFormValues((prev) => ({ ...prev, [field.id]: v }))}
                    placeholder={field.placeholder ?? ""}
                    multiline
                    className="min-h-[100px]"
                  />
                )}

                {/* Number / Measurement */}
                {(field.type === "number" || field.type === "measurement") && (
                  <View className="flex-row items-center gap-2">
                    <View className="flex-1">
                      <Input
                        value={formValues[field.id] ? String(formValues[field.id]) : ""}
                        onChangeText={(v) => setFormValues((prev) => ({ ...prev, [field.id]: v ? Number(v) : "" }))}
                        placeholder={field.placeholder ?? ""}
                        keyboardType="numeric"
                      />
                    </View>
                    {field.unit && (
                      <Text className="text-gray-500 font-medium text-sm">
                        {field.unit}
                      </Text>
                    )}
                  </View>
                )}

                {/* Multiple Choice */}
                {field.type === "multiple_choice" && (
                  <View className="space-y-2">
                    {(field.options ?? []).map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => setFormValues((prev) => ({ ...prev, [field.id]: opt }))}
                        className={`flex-row items-center py-3 px-4 rounded-xl border ${
                          formValues[field.id] === opt
                            ? "border-primary bg-primary/10"
                            : "border-gray-200"
                        }`}
                      >
                        <View
                          className={`h-5 w-5 rounded-full border-2 mr-3 items-center justify-center ${
                            formValues[field.id] === opt
                              ? "border-primary"
                              : "border-gray-300"
                          }`}
                        >
                          {formValues[field.id] === opt && (
                            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
                          )}
                        </View>
                        <Text
                          className={`text-base ${
                            formValues[field.id] === opt
                              ? "text-primary font-semibold"
                              : "text-gray-700"
                          }`}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Checkboxes */}
                {field.type === "checkboxes" && (
                  <View className="space-y-2">
                    {(field.options ?? []).map((opt) => {
                      const selected = (formValues[field.id] as string[]) ?? [];
                      const isChecked = selected.includes(opt);
                      return (
                        <TouchableOpacity
                          key={opt}
                          onPress={() => {
                            const newSelected = isChecked
                              ? selected.filter((s) => s !== opt)
                              : [...selected, opt];
                            setFormValues((prev) => ({ ...prev, [field.id]: newSelected }));
                          }}
                          className={`flex-row items-center py-3 px-4 rounded-xl border ${
                            isChecked ? "border-primary bg-primary/10" : "border-gray-200"
                          }`}
                        >
                          <View
                            className={`h-5 w-5 rounded border-2 mr-3 items-center justify-center ${
                              isChecked ? "bg-primary border-primary" : "border-gray-300"
                            }`}
                          >
                            {isChecked && (
                              <Ionicons name="checkmark" size={14} color="white" />
                            )}
                          </View>
                          <Text className="text-base text-gray-700">{opt}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {/* Scale */}
                {field.type === "scale" && (
                  <View>
                    <View className="flex-row justify-between mb-1">
                      <Text className="text-xs text-gray-400">{field.min ?? 1}</Text>
                      <Text className="text-xs text-gray-400">{field.max ?? 10}</Text>
                    </View>
                    <View className="flex-row justify-between px-1">
                      {Array.from(
                        { length: (field.max ?? 10) - (field.min ?? 1) + 1 },
                        (_, i) => (field.min ?? 1) + i
                      ).map((val) => {
                        const currentVal = (formValues[field.id] as number) ?? (field.min ?? 1);
                        return (
                          <TouchableOpacity
                            key={val}
                            onPress={() => setFormValues((prev) => ({ ...prev, [field.id]: val }))}
                            className={`h-10 w-10 rounded-full items-center justify-center ${
                              currentVal >= val ? "bg-primary" : "bg-gray-200"
                            }`}
                          >
                            <Text
                              className={`text-sm font-semibold ${
                                currentVal >= val ? "text-white" : "text-gray-500"
                              }`}
                            >
                              {val}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    <Text className="text-center text-sm font-bold text-primary mt-2">
                      {formValues[field.id] as number ?? field.min ?? 1}
                    </Text>
                  </View>
                )}

                {/* Photo */}
                {field.type === "photo" && (
                  <TouchableOpacity
                    onPress={() => handlePickImage(field.id)}
                    className="h-32 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 items-center justify-center"
                  >
                    {photoUris[field.id] ? (
                      <Text className="text-sm text-primary">Photo selected. Tap to change.</Text>
                    ) : (
                      <View className="items-center">
                        <Ionicons name="camera-outline" size={32} color="#9ca3af" />
                        <Text className="text-sm text-gray-400 mt-1">Tap to upload photo</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                )}

                {/* Date */}
                {field.type === "date" && (
                  <Input
                    value={(formValues[field.id] as string) ?? ""}
                    onChangeText={(v) => setFormValues((prev) => ({ ...prev, [field.id]: v }))}
                    placeholder="YYYY-MM-DD"
                  />
                )}

                {/* Yes/No */}
                {field.type === "yes_no" && (
                  <View className="flex-row items-center justify-between py-2">
                    <Text className="text-base text-gray-500">
                      {formValues[field.id] ? "Yes" : "No"}
                    </Text>
                    <Switch
                      value={(formValues[field.id] as boolean) ?? false}
                      onValueChange={(v) =>
                        setFormValues((prev) => ({ ...prev, [field.id]: v }))
                      }
                      trackColor={{ false: "#d1d5db", true: branding.primaryColor + "80" }}
                      thumbColor={(formValues[field.id] as boolean) ? branding.primaryColor : "#f4f3f4"}
                    />
                  </View>
                )}
              </Card>
            ))}
          </View>

          {/* Submit */}
          <View className="px-5 mt-2">
            <Button
              onPress={handleSubmit}
              loading={submitMutation.isPending}
              size="lg"
            >
              Submit Assessment
            </Button>
            <TouchableOpacity
              onPress={() => setSelectedTemplate(null)}
              className="items-center mt-3 py-2"
            >
              <Text className="text-gray-500 font-medium">Cancel</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── List View ──
  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={["bottom"]}>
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
        {/* Pending */}
        <View className="px-5 pt-4">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            Pending Assessments
          </Text>
          {templatesLoading ? (
            <ActivityIndicator size="small" color={branding.primaryColor} />
          ) : pendingTemplates.length > 0 ? (
            pendingTemplates.map((template) => (
              <Card key={template.id} className="mb-3" onPress={() => handleStartForm(template)}>
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 mr-3">
                    <Text className="text-base font-semibold text-gray-800">
                      {template.name}
                    </Text>
                    {template.description && (
                      <Text className="text-sm text-gray-500 mt-0.5" numberOfLines={2}>
                        {template.description}
                      </Text>
                    )}
                    <Text className="text-xs text-gray-400 mt-1">
                      {(template.fields ?? []).length} questions
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                </View>
              </Card>
            ))
          ) : (
            <View className="items-center py-8">
              <Ionicons name="checkmark-circle-outline" size={40} color="#9ca3af" />
              <Text className="text-gray-500 mt-2 text-sm">
                No pending assessments
              </Text>
            </View>
          )}
        </View>

        {/* Completed */}
        <View className="px-5 mt-2">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            Completed
          </Text>
          {responsesLoading ? (
            <ActivityIndicator size="small" color={branding.primaryColor} />
          ) : completedResponses.length > 0 ? (
            completedResponses.map((response) => (
              <Card key={response.id} className="mb-3">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 mr-3">
                    <Text className="text-base font-semibold text-gray-800">
                      {response.template?.name ?? "Assessment"}
                    </Text>
                    <Text className="text-xs text-gray-400 mt-1">
                      Submitted: {new Date(response.submittedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <Badge
                    label={response.reviewedAt ? "Reviewed" : "Submitted"}
                    variant={response.reviewedAt ? "success" : "warning"}
                  />
                </View>
                {response.coachNotes && (
                  <View className="mt-2 pt-2 border-t border-gray-100">
                    <Text className="text-xs font-medium text-gray-500 mb-0.5">Coach Notes:</Text>
                    <Text className="text-sm text-gray-700">{response.coachNotes}</Text>
                  </View>
                )}
              </Card>
            ))
          ) : (
            <View className="items-center py-8">
              <Ionicons name="document-text-outline" size={40} color="#9ca3af" />
              <Text className="text-gray-500 mt-2 text-sm">
                No completed assessments yet
              </Text>
            </View>
          )}
        </View>

        <View className="h-10" />
      </ScrollView>
    </SafeAreaView>
  );
}
