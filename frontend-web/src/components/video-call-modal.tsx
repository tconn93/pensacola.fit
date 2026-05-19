"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PhoneOff } from "lucide-react";

interface VideoCallModalProps {
  roomUrl: string | null;
  onClose: () => void;
}

export function VideoCallModal({ roomUrl, onClose }: VideoCallModalProps) {
  if (!roomUrl) return null;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-[95vw] h-[90vh] p-0">
        <DialogHeader className="flex flex-row items-center justify-between p-4 border-b">
          <DialogTitle>Video Call</DialogTitle>
          <Button
            variant="destructive"
            size="sm"
            onClick={onClose}
            className="gap-2"
          >
            <PhoneOff className="h-4 w-4" />
            Leave Call
          </Button>
        </DialogHeader>
        <div className="flex-1 w-full h-[calc(90vh-65px)]">
          <iframe
            src={roomUrl}
            allow="camera; microphone; fullscreen; display-capture; autoplay"
            className="w-full h-full border-0"
            title="Jitsi Meet Video Call"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
