"use client";

import Link from "next/link";
import {
  Paintbrush,
  Building2,
  UserCircle,
  CreditCard,
  ChevronRight,
} from "lucide-react";

const SETTINGS_LINKS = [
  {
    href: "/dashboard/settings/branding",
    title: "White-Label Branding",
    description: "Customize your app's look and feel — colors, logo, theme",
    icon: Paintbrush,
  },
  {
    href: "/dashboard/settings/gym",
    title: "Gym / Studio",
    description: "Manage gym details, locations, and team members",
    icon: Building2,
  },
  {
    href: "/dashboard/settings/profile",
    title: "Coach Profile",
    description: "Your bio, certifications, photo, and AI preferences",
    icon: UserCircle,
  },
  {
    href: "/dashboard/settings/billing",
    title: "Subscription & Billing",
    description: "Plan, payment methods, and billing history",
    icon: CreditCard,
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your coach account and branding
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SETTINGS_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-xl border bg-card p-6 shadow-sm hover:shadow-md transition-all flex items-start gap-4 group"
          >
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <link.icon className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold group-hover:text-primary transition-colors">
                {link.title}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {link.description}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-2.5" />
          </Link>
        ))}
      </div>
    </div>
  );
}
