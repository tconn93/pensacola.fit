"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Calendar as CalendarIcon, Clock, MapPin, Video } from "lucide-react";
import { VideoCallModal } from "@/components/video-call-modal";

const EVENTS = [
  { id: "1", title: "Jane Smith - PT Session", type: "APPOINTMENT", time: "9:00 AM - 10:00 AM", location: "Main Studio" },
  { id: "2", title: "HIIT Class", type: "CLASS", time: "12:00 PM - 12:45 PM", location: "Studio B", attendees: 12 },
  { id: "3", title: "John Doe - Check-in", type: "APPOINTMENT", time: "2:00 PM - 2:30 PM", location: "Virtual", virtual: true, videoRoomUrl: "https://meet.jit.si/pensacola-fit-demo-class" },
  { id: "4", title: "Upper Body WOD", type: "WORKOUT", time: "All Day", location: "Assigned" },
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const today = new Date();

export default function CalendarPage() {
  const [videoCallRoomUrl, setVideoCallRoomUrl] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Schedule and manage appointments, classes, and workouts
          </p>
        </div>
        <Button className="gap-2">
          <Plus className="h-4 w-4" /> New Event
        </Button>
      </div>

      {/* Week Strip */}
      <Card>
        <CardContent className="pt-4 pb-2">
          <div className="flex justify-between items-center mb-4">
            <Button variant="ghost" size="sm">{"<"} Prev Week</Button>
            <h3 className="font-semibold">
              {today.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </h3>
            <Button variant="ghost" size="sm">Next Week {">"}</Button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {DAYS.map((day, i) => {
              const date = new Date(today);
              date.setDate(today.getDate() - today.getDay() + i + 1); // Monday start
              const isToday = date.toDateString() === today.toDateString();
              return (
                <div
                  key={day}
                  className={`text-center py-2 rounded-lg ${
                    isToday ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                  }`}
                >
                  <p className="text-xs font-medium">{day}</p>
                  <p className="text-lg font-bold">{date.getDate()}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Events */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Today&apos;s Schedule</h2>
        <div className="space-y-3">
          {EVENTS.filter((e) => e.type !== "WORKOUT").map((event) => (
            <div
              key={event.id}
              className="flex items-center gap-4 p-4 rounded-xl border bg-card shadow-sm hover:shadow transition-all"
            >
              <div className="text-center flex-shrink-0 w-16">
                <p className="text-xs text-muted-foreground font-medium">
                  {event.time.split(" - ")[0].replace(":00 ", " ")}
                </p>
                <p className="text-lg font-bold text-primary">9</p>
                <p className="text-xs text-muted-foreground">AM</p>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{event.title}</h3>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {event.time}
                  </span>
                  <span className="flex items-center gap-1">
                    {event.virtual ? (
                      <Video className="h-3 w-3" />
                    ) : (
                      <MapPin className="h-3 w-3" />
                    )}{" "}
                    {event.location}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">
                  {event.type === "APPOINTMENT" ? "Appointment" : "Class"}
                </Badge>
                {event.attendees && (
                  <Badge variant="outline">{event.attendees} attending</Badge>
                )}
                {"videoRoomUrl" in event && event.videoRoomUrl && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setVideoCallRoomUrl(event.videoRoomUrl ?? null)}
                  >
                    <Video className="h-3.5 w-3.5" />
                    Join Call
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <VideoCallModal
        roomUrl={videoCallRoomUrl}
        onClose={() => setVideoCallRoomUrl(null)}
      />
    </div>
  );
}
