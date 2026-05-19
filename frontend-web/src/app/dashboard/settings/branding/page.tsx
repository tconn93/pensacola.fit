"use client";

import { useState, useEffect } from "react";
import { useBranding, useUpdateBranding, BrandingConfig } from "@/lib/hooks/use-branding";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectItem } from "@/components/ui/select";
import { ColorPicker } from "@/components/ui/color-picker";
import { FileUpload } from "@/components/ui/file-upload";
import { LivePreview } from "@/components/dashboard/live-preview";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Save, Loader2, Crown, Building2 } from "lucide-react";

export default function BrandingSettingsPage() {
  const { data, isLoading } = useBranding();
  const updateMutation = useUpdateBranding();
  const { addToast } = useToast();

  const [form, setForm] = useState<Partial<BrandingConfig>>({
    appName: "",
    logoUrl: null,
    splashUrl: null,
    primaryColor: "#1a73e8",
    secondaryColor: "#34a853",
    accentColor: "#ea4335",
    backgroundColor: "#ffffff",
    textColor: "#111111",
    welcomeVideoUrl: null,
    customBadges: [],
    navIconStyle: "filled",
    animationsEnabled: true,
    brandingTier: "PRO",
    iosAppStoreUrl: null,
    androidAppStoreUrl: null,
  });

  useEffect(() => {
    if (data) {
      setForm({
        appName: data.appName,
        logoUrl: data.logoUrl,
        splashUrl: data.splashUrl,
        primaryColor: data.primaryColor,
        secondaryColor: data.secondaryColor,
        accentColor: data.accentColor,
        backgroundColor: data.backgroundColor ?? "#ffffff",
        textColor: data.textColor ?? "#111111",
        welcomeVideoUrl: data.welcomeVideoUrl,
        customBadges: data.customBadges ?? [],
        navIconStyle: data.navIconStyle ?? "filled",
        animationsEnabled: data.animationsEnabled ?? true,
        brandingTier: data.brandingTier,
        iosAppStoreUrl: data.iosAppStoreUrl,
        androidAppStoreUrl: data.androidAppStoreUrl,
      });
    }
  }, [data]);

  const handleSave = async () => {
    try {
      await updateMutation.mutateAsync(form);
      addToast({
        title: "Branding saved",
        description: "Your white-label settings have been updated.",
        variant: "success",
      });
    } catch {
      addToast({
        title: "Failed to save",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isStudio = form.brandingTier === "STUDIO";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">White-Label Branding</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Customize how your branded app looks to clients
          </p>
        </div>
        <Button onClick={handleSave} disabled={updateMutation.isPending} className="gap-2">
          {updateMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Changes
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Settings Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tier Badge */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {isStudio ? (
                    <Building2 className="h-8 w-8 text-purple-600" />
                  ) : (
                    <Crown className="h-8 w-8 text-amber-500" />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg">
                        {isStudio ? "Studio / Gym Plan" : "Pro Plan"}
                      </h3>
                      <Badge variant={isStudio ? "default" : "secondary"}>
                        {isStudio ? "STUDIO" : "PRO"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {isStudio
                        ? "Full custom app store listing with your own iOS and Android app URLs"
                        : "Customize in-app branding for your clients"}
                    </p>
                  </div>
                </div>
              </div>

              {isStudio && (
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">
                      iOS App Store URL
                    </label>
                    <Input
                      value={form.iosAppStoreUrl ?? ""}
                      onChange={(e) =>
                        setForm({ ...form, iosAppStoreUrl: e.target.value || null })
                      }
                      placeholder="https://apps.apple.com/..."
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">
                      Android App Store URL
                    </label>
                    <Input
                      value={form.androidAppStoreUrl ?? ""}
                      onChange={(e) =>
                        setForm({ ...form, androidAppStoreUrl: e.target.value || null })
                      }
                      placeholder="https://play.google.com/..."
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>App Identity</CardTitle>
              <CardDescription>
                What your clients see as the app name and branding
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  App Name
                </label>
                <Input
                  value={form.appName ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, appName: e.target.value })
                  }
                  placeholder="My Fitness App"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FileUpload
                  label="App Logo"
                  value={form.logoUrl ?? null}
                  onChange={(url) => setForm({ ...form, logoUrl: url })}
                />
                <FileUpload
                  label="Splash Screen"
                  value={form.splashUrl ?? null}
                  onChange={(url) => setForm({ ...form, splashUrl: url })}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Welcome Video URL
                </label>
                <Input
                  value={form.welcomeVideoUrl ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      welcomeVideoUrl: e.target.value || null,
                    })
                  }
                  placeholder="https://youtube.com/watch?v=... or https://vimeo.com/..."
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Shown to clients on their first login
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Color Theme */}
          <Card>
            <CardHeader>
              <CardTitle>Color Theme</CardTitle>
              <CardDescription>
                Pick your brand colors. Changes reflect in the live preview immediately.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ColorPicker
                  label="Primary Color"
                  value={form.primaryColor ?? "#1a73e8"}
                  onChange={(c) => setForm({ ...form, primaryColor: c })}
                />
                <ColorPicker
                  label="Secondary Color"
                  value={form.secondaryColor ?? "#34a853"}
                  onChange={(c) => setForm({ ...form, secondaryColor: c })}
                />
                <ColorPicker
                  label="Accent Color"
                  value={form.accentColor ?? "#ea4335"}
                  onChange={(c) => setForm({ ...form, accentColor: c })}
                />
                <ColorPicker
                  label="Background Color"
                  value={form.backgroundColor ?? "#ffffff"}
                  onChange={(c) => setForm({ ...form, backgroundColor: c })}
                />
                <ColorPicker
                  label="Text Color"
                  value={form.textColor ?? "#111111"}
                  onChange={(c) => setForm({ ...form, textColor: c })}
                />
              </div>
            </CardContent>
          </Card>

          {/* UI Preferences */}
          <Card>
            <CardHeader>
              <CardTitle>UI Preferences</CardTitle>
              <CardDescription>
                Fine-tune how the app interface looks
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Navigation Icon Style
                </label>
                <Select
                  value={form.navIconStyle ?? "filled"}
                  onValueChange={(v) =>
                    setForm({ ...form, navIconStyle: v as "filled" | "outlined" })
                  }
                >
                  <SelectItem value="filled">Filled</SelectItem>
                  <SelectItem value="outlined">Outlined</SelectItem>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Custom Badges & Animations</p>
                  <p className="text-xs text-muted-foreground">
                    Enable branded badges and celebration animations
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      animationsEnabled: !form.animationsEnabled,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    form.animationsEnabled ? "bg-primary" : "bg-gray-200"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      form.animationsEnabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Custom Badges */}
          <Card>
            <CardHeader>
              <CardTitle>Custom Badges</CardTitle>
              <CardDescription>
                Gym-branded achievement badges shown to clients alongside system badges
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Existing badges */}
              {(form.customBadges || []).length > 0 && (
                <div className="space-y-2">
                  {(form.customBadges || []).map((badge: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between bg-muted/30 p-3 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          {badge.imageUrl ? (
                            <img src={badge.imageUrl} alt={badge.name} className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                            </svg>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{badge.name}</p>
                          <p className="text-xs text-muted-foreground">{badge.description}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-700"
                        onClick={() => {
                          const updated = (form.customBadges || []).filter((_, i) => i !== idx);
                          setForm({ ...form, customBadges: updated });
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add new badge */}
              <div className="border-t pt-4">
                <p className="text-sm font-medium mb-3">Add New Badge</p>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium mb-1 block">Badge Name</label>
                    <Input
                      placeholder="e.g., Iron Warrior"
                      id="newBadgeName"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1 block">Description</label>
                    <Input
                      placeholder="e.g., Completed 50 workouts"
                      id="newBadgeDesc"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1 block">Image URL (optional)</label>
                    <Input
                      placeholder="https://..."
                      id="newBadgeImageUrl"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    onClick={() => {
                      const nameEl = document.getElementById("newBadgeName") as HTMLInputElement;
                      const descEl = document.getElementById("newBadgeDesc") as HTMLInputElement;
                      const imageEl = document.getElementById("newBadgeImageUrl") as HTMLInputElement;
                      const name = nameEl?.value?.trim();
                      const description = descEl?.value?.trim();
                      const imageUrl = imageEl?.value?.trim() || null;
                      if (!name || !description) {
                        addToast({ title: "Name and description are required", variant: "destructive" });
                        return;
                      }
                      const newBadge = { name, imageUrl, description };
                      const updated = [...(form.customBadges || []), newBadge];
                      setForm({ ...form, customBadges: updated });
                      // Clear inputs
                      if (nameEl) nameEl.value = "";
                      if (descEl) descEl.value = "";
                      if (imageEl) imageEl.value = "";
                      addToast({ title: "Badge added", variant: "success" });
                    }}
                  >
                    Add Badge
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Save Button (Bottom) */}
          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              disabled={updateMutation.isPending}
              size="lg"
              className="gap-2"
            >
              {updateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Branding Settings
            </Button>
          </div>
        </div>

        {/* Live Preview Panel */}
        <div className="lg:col-span-1">
          <div className="sticky top-20">
            <Card>
              <CardContent className="pt-6">
                <LivePreview
                  appName={form.appName ?? "My App"}
                  primaryColor={form.primaryColor ?? "#1a73e8"}
                  secondaryColor={form.secondaryColor ?? "#34a853"}
                  accentColor={form.accentColor ?? "#ea4335"}
                  logoUrl={form.logoUrl ?? null}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
