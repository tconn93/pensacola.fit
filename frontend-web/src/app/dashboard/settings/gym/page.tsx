"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Save, Plus, X, Loader2 } from "lucide-react";

interface TeamCoach {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Location {
  id: string;
  name: string;
  address: string;
  phone: string;
}

export default function GymSettingsPage() {
  const { addToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [gymName, setGymName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");

  const [coaches, setCoaches] = useState<TeamCoach[]>([
    { id: "1", name: "Coach Tyler", email: "tyler@pensacola.fit", role: "Owner" },
  ]);
  const [newCoachEmail, setNewCoachEmail] = useState("");

  const [locations, setLocations] = useState<Location[]>([]);
  const [newLocation, setNewLocation] = useState({ name: "", address: "", phone: "" });

  const handleSave = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));
    setSaving(false);
    addToast({
      title: "Gym settings saved",
      variant: "success",
    });
  };

  const addCoach = () => {
    if (newCoachEmail && !coaches.find((c) => c.email === newCoachEmail)) {
      setCoaches([
        ...coaches,
        {
          id: Math.random().toString(36),
          name: newCoachEmail.split("@")[0],
          email: newCoachEmail,
          role: "Coach",
        },
      ]);
      setNewCoachEmail("");
      addToast({ title: "Coach invited", description: `Invitation sent to ${newCoachEmail}`, variant: "success" });
    }
  };

  const removeCoach = (id: string) => {
    setCoaches(coaches.filter((c) => c.id !== id));
  };

  const addLocation = () => {
    if (newLocation.name) {
      setLocations([
        ...locations,
        { id: Math.random().toString(36), ...newLocation },
      ]);
      setNewLocation({ name: "", address: "", phone: "" });
    }
  };

  const removeLocation = (id: string) => {
    setLocations(locations.filter((l) => l.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gym / Studio Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your gym details, team, and locations
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gym Details */}
        <Card>
          <CardHeader>
            <CardTitle>Gym Details</CardTitle>
            <CardDescription>Your gym's public information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Gym Name</label>
              <Input value={gymName} onChange={(e) => setGymName(e.target.value)} placeholder="Pensacola Strong Gym" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Address</label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="123 Fitness Blvd, Pensacola, FL" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Phone</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(850) 555-0123" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Email</label>
                <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="info@gym.com" type="email" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Website</label>
              <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://yourgym.com" type="url" />
            </div>
          </CardContent>
        </Card>

        {/* Team Management */}
        <Card>
          <CardHeader>
            <CardTitle>Team Management</CardTitle>
            <CardDescription>Coaches with access to this gym account</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={newCoachEmail}
                onChange={(e) => setNewCoachEmail(e.target.value)}
                placeholder="coach@email.com"
                type="email"
              />
              <Button onClick={addCoach} variant="outline" className="gap-2 flex-shrink-0">
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            <div className="space-y-2">
              {coaches.map((coach) => (
                <div key={coach.id} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <Avatar fallback={coach.name} size="sm" />
                    <div>
                      <p className="text-sm font-medium">{coach.name}</p>
                      <p className="text-xs text-muted-foreground">{coach.email}</p>
                    </div>
                    <Badge variant="secondary" className="text-xs">{coach.role}</Badge>
                  </div>
                  {coach.role !== "Owner" && (
                    <button onClick={() => removeCoach(coach.id)} className="text-gray-400 hover:text-red-500">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Locations */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Locations</CardTitle>
            <CardDescription>Manage multiple gym locations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                value={newLocation.name}
                onChange={(e) => setNewLocation({ ...newLocation, name: e.target.value })}
                placeholder="Location name"
              />
              <Input
                value={newLocation.address}
                onChange={(e) => setNewLocation({ ...newLocation, address: e.target.value })}
                placeholder="Address"
              />
              <div className="flex gap-2">
                <Input
                  value={newLocation.phone}
                  onChange={(e) => setNewLocation({ ...newLocation, phone: e.target.value })}
                  placeholder="Phone"
                  className="flex-1"
                />
                <Button onClick={addLocation} variant="outline" className="gap-2 flex-shrink-0">
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </div>
            {locations.length > 0 && (
              <div className="space-y-2">
                {locations.map((loc) => (
                  <div key={loc.id} className="flex items-center justify-between p-3 rounded-lg border">
                    <div>
                      <p className="text-sm font-medium">{loc.name}</p>
                      <p className="text-xs text-muted-foreground">{loc.address}{loc.phone ? ` - ${loc.phone}` : ""}</p>
                    </div>
                    <button onClick={() => removeLocation(loc.id)} className="text-gray-400 hover:text-red-500">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {locations.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">
                No additional locations yet. Add one above.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
