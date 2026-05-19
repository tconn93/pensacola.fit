"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Select, SelectItem } from "@/components/ui/select";
import { FileUpload } from "@/components/ui/file-upload";
import { Badge } from "@/components/ui/badge";
import { Save, Plus, X, Loader2 } from "lucide-react";

export default function ProfileSettingsPage() {
  const { addToast } = useToast();
  const [saving, setSaving] = useState(false);

  const [displayName, setDisplayName] = useState("Coach Tyler");
  const [bio, setBio] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [specialties, setSpecialties] = useState<string[]>([
    "Strength Training",
    "Hypertrophy",
    "Nutrition Coaching",
  ]);
  const [newSpecialty, setNewSpecialty] = useState("");
  const [certifications, setCertifications] = useState<string[]>([
    "NASM-CPT",
    "Precision Nutrition L1",
  ]);
  const [newCert, setNewCert] = useState("");

  // Notification Preferences
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyPush, setNotifyPush] = useState(true);
  const [notifyCheckIns, setNotifyCheckIns] = useState(true);
  const [notifyReports, setNotifyReports] = useState(true);

  // AI Preferences
  const [aiProvider, setAiProvider] = useState("openai");
  const [defaultAiModel, setDefaultAiModel] = useState("gpt-4o");

  const models: Record<string, string[]> = {
    openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo"],
    anthropic: ["claude-sonnet-4-20250514", "claude-opus-4-20250514", "claude-haiku-3.5"],
    google: ["gemini-2.5-pro", "gemini-2.5-flash"],
  };

  const toggleOption = (val: boolean, setter: (v: boolean) => void) => (
    <button
      type="button"
      onClick={() => setter(!val)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        val ? "bg-primary" : "bg-gray-200"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          val ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));
    setSaving(false);
    addToast({ title: "Profile saved", variant: "success" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Coach Profile</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Your public profile, certifications, and preferences
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Profile
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>How clients see you in the app</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FileUpload
              label="Profile Photo"
              value={photoUrl}
              onChange={setPhotoUrl}
            />
            <div>
              <label className="text-sm font-medium mb-1.5 block">Display Name</label>
              <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Bio</label>
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell your clients about your coaching philosophy..."
                rows={4}
              />
            </div>
          </CardContent>
        </Card>

        {/* Specialties & Certs */}
        <Card>
          <CardHeader>
            <CardTitle>Specialties & Certifications</CardTitle>
            <CardDescription>Highlight your expertise</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Specialties</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newSpecialty}
                  onChange={(e) => setNewSpecialty(e.target.value)}
                  placeholder="e.g., Powerlifting"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newSpecialty) {
                      setSpecialties([...specialties, newSpecialty]);
                      setNewSpecialty("");
                    }
                  }}
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    if (newSpecialty) {
                      setSpecialties([...specialties, newSpecialty]);
                      setNewSpecialty("");
                    }
                  }}
                  className="gap-1 flex-shrink-0"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {specialties.map((s) => (
                  <Badge key={s} variant="secondary" className="gap-1">
                    {s}
                    <button onClick={() => setSpecialties(specialties.filter((x) => x !== s))}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 block">Certifications</label>
              <div className="flex gap-2 mb-2">
                <Input
                  value={newCert}
                  onChange={(e) => setNewCert(e.target.value)}
                  placeholder="e.g., NASM-CPT"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newCert) {
                      setCertifications([...certifications, newCert]);
                      setNewCert("");
                    }
                  }}
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    if (newCert) {
                      setCertifications([...certifications, newCert]);
                      setNewCert("");
                    }
                  }}
                  className="gap-1 flex-shrink-0"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {certifications.map((c) => (
                  <Badge key={c} variant="default" className="gap-1">
                    {c}
                    <button onClick={() => setCertifications(certifications.filter((x) => x !== c))}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notification Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Notification Preferences</CardTitle>
            <CardDescription>How you want to be notified</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: "Email notifications", desc: "Receive summary emails", value: notifyEmail, setter: setNotifyEmail },
              { label: "Push notifications", desc: "Browser and mobile push alerts", value: notifyPush, setter: setNotifyPush },
              { label: "Client check-ins", desc: "When a client submits their weekly check-in", value: notifyCheckIns, setter: setNotifyCheckIns },
              { label: "Weekly reports", desc: "Auto-generated weekly client reports", value: notifyReports, setter: setNotifyReports },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                {toggleOption(item.value, item.setter)}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* AI Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>AI Preferences</CardTitle>
            <CardDescription>
              Configure your AI provider for generating workouts and meal plans
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">AI Provider</label>
              <Select value={aiProvider} onValueChange={(v) => { setAiProvider(v); setDefaultAiModel(models[v]?.[0] ?? ""); }}>
                <SelectItem value="openai">OpenAI</SelectItem>
                <SelectItem value="anthropic">Anthropic</SelectItem>
                <SelectItem value="google">Google</SelectItem>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Default Model</label>
              <Select value={defaultAiModel} onValueChange={setDefaultAiModel}>
                {(models[aiProvider] ?? []).map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
