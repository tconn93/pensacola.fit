"use client";

import { useState } from "react";
import { useClients, useCreateInvitation, useInvitations, useRevokeInvitation } from "@/lib/hooks/use-clients";
import { useCoachProfile } from "@/lib/hooks/use-coach";
import { useToast } from "@/components/ui/toast";
import { ClientCard } from "@/components/dashboard/client-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Search,
  Plus,
  Users,
  Loader2,
  Copy,
  Check,
  Link2,
  Mail,
  Trash2,
  Calendar,
  Clock,
  MessageSquare,
} from "lucide-react";

const FILTER_TAGS = ["All", "Active", "Pending", "Archived"];

export default function ClientsPage() {
  const { data: clients, isLoading } = useClients();
  const { data: profile } = useCoachProfile();
  const coachId = profile?.id ?? "";
  const createInvitation = useCreateInvitation(coachId);
  const { data: invitations } = useInvitations(coachId);
  const revokeInvitation = useRevokeInvitation(coachId);
  const { addToast } = useToast();

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [newClient, setNewClient] = useState({
    email: "",
    message: "",
    expiresInDays: 30,
  });
  const [createdInvite, setCreatedInvite] = useState<{
    inviteUrl: string;
    token: string;
    email: string | null;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const filteredClients = (clients ?? []).filter((c) => {
    const matchesSearch =
      !search ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      (c.profile?.name ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      activeFilter === "All" ||
      (activeFilter === "Active" && c.status === "active") ||
      (activeFilter === "Pending" && c.status === "pending") ||
      (activeFilter === "Archived" && c.status === "archived");
    return matchesSearch && matchesFilter;
  });

  const handleCreateInvite = async () => {
    try {
      const result = await createInvitation.mutateAsync({
        email: newClient.email || undefined,
        message: newClient.message || undefined,
        expiresInDays: newClient.expiresInDays,
      });
      setCreatedInvite({
        inviteUrl: result.inviteUrl,
        token: result.token,
        email: result.email,
      });
      addToast({
        title: "Invitation created",
        description: "Share the link with your client.",
        variant: "success",
      });
    } catch {
      addToast({
        title: "Failed to create invitation",
        description: "Make sure your gym is set up in Settings.",
        variant: "destructive",
      });
    }
  };

  const handleCopyLink = async () => {
    if (!createdInvite?.inviteUrl) return;
    try {
      await navigator.clipboard.writeText(createdInvite.inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select the text
      const input = document.querySelector<HTMLInputElement>("#invite-link-input");
      input?.select();
      document.execCommand("copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyMessage = async () => {
    if (!createdInvite?.inviteUrl) return;
    const msg = [
      newClient.message ? `${newClient.message}\n` : "",
      `Join me on ${profile?.displayName ?? "my coaching app"}!`,
      "",
      createdInvite.inviteUrl,
    ].filter(Boolean).join("\n");
    try {
      await navigator.clipboard.writeText(msg);
      addToast({ title: "Message copied", description: "Ready to paste in a text or email.", variant: "success" });
    } catch {
      // ignore
    }
  };

  const handleRevoke = async (invitationId: string) => {
    try {
      await revokeInvitation.mutateAsync(invitationId);
      addToast({ title: "Invitation revoked", variant: "success" });
    } catch {
      addToast({ title: "Failed to revoke", variant: "destructive" });
    }
  };

  const handleCloseInvite = () => {
    setShowInviteDialog(false);
    setCreatedInvite(null);
    setCopied(false);
    setNewClient({ email: "", message: "", expiresInDays: 30 });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {clients?.length ?? 0} total clients
          </p>
        </div>
        <Button onClick={() => setShowInviteDialog(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Invite Client
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search clients by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1">
          {FILTER_TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => setActiveFilter(tag)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeFilter === tag
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Client Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="text-center py-20">
          <Users className="h-16 w-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">
            {clients?.length === 0
              ? "No clients yet"
              : "No clients match your filters"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {clients?.length === 0
              ? "Start building your client roster"
              : "Try adjusting your search or filter"}
          </p>
          {clients?.length === 0 && (
            <Button onClick={() => setShowInviteDialog(true)} className="gap-2">
              <Plus className="h-4 w-4" /> Invite Your First Client
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClients.map((client) => (
            <ClientCard
              key={client.id}
              id={client.id}
              name={client.profile?.name ?? "Unnamed"}
              email={client.email}
              tags={client.tags}
              complianceRate={client.complianceRate}
              status={client.status as "active" | "pending" | "archived"}
            />
          ))}
        </div>
      )}

      {/* Pending Invitations */}
      {(invitations?.filter((i) => i.status === "pending").length ?? 0) > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Pending Invitations</h2>
          <div className="space-y-2">
            {invitations
              ?.filter((i) => i.status === "pending")
              .map((inv) => (
                <Card key={inv.id}>
                  <CardContent className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">
                          {inv.email ?? "No email specified"}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Expires {new Date(inv.expiresAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRevoke(inv.id)}
                      className="text-red-500 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
          </div>
        </div>
      )}

      {/* Invite Dialog */}
      <Dialog open={showInviteDialog} onOpenChange={(open) => {
        if (!open) handleCloseInvite();
        else setShowInviteDialog(true);
      }}>
        <DialogContent className="max-w-lg">
          {!createdInvite ? (
            <>
              <DialogHeader
                onClose={handleCloseInvite}
              >
                <DialogTitle>Invite a New Client</DialogTitle>
                <DialogDescription>
                  Create a sign-up link your client can use to join. They will be
                  automatically assigned to you.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 p-6">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Client Email{" "}
                    <span className="text-muted-foreground">(optional)</span>
                  </label>
                  <Input
                    value={newClient.email}
                    onChange={(e) =>
                      setNewClient({ ...newClient, email: e.target.value })
                    }
                    placeholder="client@email.com"
                    type="email"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Pre-fills their signup. Leave blank to create a generic link
                    anyone can use.
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Personal Message{" "}
                    <span className="text-muted-foreground">(optional)</span>
                  </label>
                  <Input
                    value={newClient.message}
                    onChange={(e) =>
                      setNewClient({ ...newClient, message: e.target.value })
                    }
                    placeholder="Excited to work together!"
                    maxLength={500}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Link Expires In
                  </label>
                  <div className="flex gap-2">
                    {[7, 14, 30, 60].map((days) => (
                      <button
                        key={days}
                        onClick={() =>
                          setNewClient({ ...newClient, expiresInDays: days })
                        }
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                          newClient.expiresInDays === days
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {days} days
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview the signup link */}
                <div className="rounded-lg bg-muted/50 border p-4">
                  <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
                    Your Client Will See
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Link2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {profile?.displayName ?? "Your Coach"} invited you to join
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {newClient.email
                          ? `Signup pre-filled for ${newClient.email}`
                          : "Open signup link"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={handleCloseInvite}>
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateInvite}
                  disabled={createInvitation.isPending}
                  className="gap-2"
                >
                  {createInvitation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Generate Invite Link
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader
                onClose={handleCloseInvite}
              >
                <DialogTitle>Invitation Ready!</DialogTitle>
                <DialogDescription>
                  Share this link with your client. They will sign up with your
                  branding and be automatically assigned to you.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6 p-6">
                {/* Copy Link */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Sign-Up Link
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id="invite-link-input"
                      value={createdInvite.inviteUrl}
                      readOnly
                      className="font-mono text-sm"
                    />
                    <Button
                      onClick={handleCopyLink}
                      variant={copied ? "default" : "outline"}
                      className={`gap-2 shrink-0 ${copied ? "bg-green-600 hover:bg-green-700" : ""}`}
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Copy as Message */}
                <Button
                  variant="outline"
                  onClick={handleCopyMessage}
                  className="w-full gap-2"
                >
                  <MessageSquare className="h-4 w-4" />
                  Copy as Invitation Message
                </Button>

                {/* Share Options */}
                <div className="rounded-lg bg-muted/50 border p-4">
                  <h4 className="text-sm font-medium mb-2">Share via:</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`mailto:${createdInvite.email ?? ""}?subject=${encodeURIComponent("Join me on " + (profile?.displayName ?? "my coaching app"))}&body=${encodeURIComponent(createdInvite.inviteUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-2 rounded-lg border bg-white hover:bg-gray-50 text-sm transition-colors"
                    >
                      <Mail className="h-4 w-4" />
                      Email
                    </a>
                    <a
                      href={`sms:?body=${encodeURIComponent(createdInvite.inviteUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-2 rounded-lg border bg-white hover:bg-gray-50 text-sm transition-colors"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Text
                    </a>
                  </div>
                </div>

                {/* Link Details */}
                <div className="text-xs text-muted-foreground space-y-1">
                  <p className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Expires{" "}
                    {new Date(
                      Date.now() + newClient.expiresInDays * 86400000
                    ).toLocaleDateString()}
                  </p>
                  {createdInvite.email && (
                    <p className="flex items-center gap-1">
                      <Mail className="h-3 w-3" />
                      Pre-filled for {createdInvite.email}
                    </p>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCloseInvite} className="w-full">
                  Done
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
