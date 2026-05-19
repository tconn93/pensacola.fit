"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CreditCard, Check, Loader2, Crown, ArrowUpRight, ExternalLink } from "lucide-react";
import {
  useSubscription,
  useProducts,
  useCheckout,
  useBillingPortal,
  type BillingProduct,
  type SubscriptionData,
  type PaymentRecord,
} from "@/lib/hooks/use-billing";

const PLAN_FEATURES: Record<string, string[]> = {
  Starter: [
    "Up to 5 clients",
    "Basic workout builder",
    "Meal plan templates",
    "Client check-ins",
    "Email support",
  ],
  Pro: [
    "Up to 30 clients",
    "AI workout & meal plan builder",
    "Unlimited programs",
    "Client messaging",
    "Progress tracking",
    "Habit coaching",
    "White-label branding",
    "Priority support",
  ],
  Studio: [
    "Unlimited clients",
    "Everything in Pro",
    "Full custom app store listing",
    "Team management",
    "Multiple locations",
    "Custom badges & challenges",
    "API access",
    "Dedicated account manager",
  ],
};

function formatPrice(product: BillingProduct): { price: string; period: string } {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: product.currency.toUpperCase(),
    minimumFractionDigits: 0,
  });
  const price = formatter.format(product.price);
  const period = product.interval ? `/${product.interval}` : "";
  return { price, period };
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function BillingSettingsPage() {
  const { addToast } = useToast();
  const { data: subData, isLoading: subLoading } = useSubscription();
  const { data: products, isLoading: productsLoading } = useProducts();
  const checkout = useCheckout();
  const portal = useBillingPortal();
  const [checkoutProductId, setCheckoutProductId] = useState<string | null>(null);

  const activeSubscription: SubscriptionData | null =
    subData?.subscriptions?.find((s) => s.status === "ACTIVE" || s.status === "TRIALING") ?? null;

  const payments: PaymentRecord[] = subData?.recentPayments ?? [];

  const handleCheckout = async (product: BillingProduct) => {
    setCheckoutProductId(product.id);
    try {
      const result = await checkout.mutateAsync({
        productId: product.id,
        successUrl: `${window.location.origin}/dashboard/settings/billing?success=true`,
        cancelUrl: `${window.location.origin}/dashboard/settings/billing?canceled=true`,
      });
      if (result.sessionUrl) {
        window.location.href = result.sessionUrl;
      }
    } catch (err: any) {
      addToast({
        title: "Checkout failed",
        description: err.message || "Could not create checkout session",
        variant: "destructive",
      });
    } finally {
      setCheckoutProductId(null);
    }
  };

  const handleManageBilling = async () => {
    try {
      const result = await portal.mutateAsync(
        `${window.location.origin}/dashboard/settings/billing`,
      );
      if (result.portalUrl) {
        window.location.href = result.portalUrl;
      }
    } catch (err: any) {
      addToast({
        title: "Could not open billing portal",
        description: err.message || "Please try again later",
        variant: "destructive",
      });
    }
  };

  const isLoading = subLoading || productsLoading;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subscription & Billing</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your plan, payment methods, and billing history
        </p>
      </div>

      {/* Current Plan */}
      <Card>
        <CardHeader>
          <CardTitle>Current Plan</CardTitle>
          <CardDescription>
            {activeSubscription
              ? `You are on the ${activeSubscription.product?.name ?? "Active"} plan`
              : "You don't have an active subscription"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : activeSubscription ? (
            <div className="flex items-center justify-between p-4 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Crown className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{activeSubscription.product?.name ?? "Active"} Plan</p>
                    <Badge variant="default">
                      {activeSubscription.status === "TRIALING" ? "Trial" : "Active"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {activeSubscription.product
                      ? `${new Intl.NumberFormat("en-US", {
                          style: "currency",
                          currency: activeSubscription.product.currency.toUpperCase(),
                          minimumFractionDigits: 0,
                        }).format(activeSubscription.product.price)}${activeSubscription.product.interval ? `/${activeSubscription.product.interval}` : ""}`
                      : ""}
                    {activeSubscription.cancelAtPeriodEnd
                      ? ` - Canceled, ends ${formatDate(activeSubscription.currentPeriodEnd)}`
                      : ` - Renews ${formatDate(activeSubscription.currentPeriodEnd)}`}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleManageBilling}
                  disabled={portal.isPending}
                  className="gap-1"
                >
                  {portal.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ExternalLink className="h-3.5 w-3.5" />
                  )}
                  Manage Billing
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              <p>Choose a plan below to get started.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Plans */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Available Plans</h2>
        {productsLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(products ?? []).map((product) => {
              const { price, period } = formatPrice(product);
              const features = PLAN_FEATURES[product.name] ?? [];
              const isCurrentPlan = activeSubscription?.productId === product.id;
              const isCheckingOut = checkoutProductId === product.id;

              return (
                <Card
                  key={product.id}
                  className={isCurrentPlan ? "border-primary ring-2 ring-primary/20" : ""}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>{product.name}</CardTitle>
                      {isCurrentPlan && <Badge>Current</Badge>}
                    </div>
                    <CardDescription>{product.description || ""}</CardDescription>
                    <div className="mt-2">
                      <span className="text-3xl font-bold">{price}</span>
                      <span className="text-muted-foreground">{period}</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {features.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-sm">
                          <Check className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    {!isCurrentPlan && (
                      <Button
                        className="w-full mt-4"
                        variant={product.name === "Studio" ? "default" : "outline"}
                        onClick={() => handleCheckout(product)}
                        disabled={isCheckingOut}
                      >
                        {isCheckingOut ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : product.name === "Studio" ? (
                          <>
                            Upgrade to {product.name} <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                          </>
                        ) : (
                          `Switch to ${product.name}`
                        )}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment Method */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Method</CardTitle>
          <CardDescription>Manage your payment methods in the Stripe Customer Portal</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div className="flex items-center gap-3">
              <CreditCard className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Payment methods managed via Stripe</p>
                <p className="text-xs text-muted-foreground">
                  Add, remove, or update cards in the billing portal
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleManageBilling}
              disabled={portal.isPending}
            >
              {portal.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Billing History */}
      <Card>
        <CardHeader>
          <CardTitle>Billing History</CardTitle>
          <CardDescription>Your recent invoices and payments</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <p>No payments yet.</p>
            </div>
          ) : (
            payments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between p-3 rounded-lg border"
              >
                <div>
                  <p className="text-sm font-medium">
                    {payment.description || payment.stripePaymentId}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDate(payment.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: payment.currency.toUpperCase(),
                      minimumFractionDigits: 2,
                    }).format(payment.amount)}
                  </span>
                  <Badge
                    variant={
                      payment.status === "SUCCEEDED"
                        ? "success"
                        : payment.status === "FAILED"
                          ? "destructive"
                          : "outline"
                    }
                  >
                    {payment.status}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
