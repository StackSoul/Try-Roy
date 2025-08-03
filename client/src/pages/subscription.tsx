import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  CreditCard,
  Crown,
  Star,
  Zap,
  Building,
  Check,
  X,
  AlertCircle,
  TrendingUp,
  Calendar,
  DollarSign,
} from "lucide-react";
import Header from "@/components/header";
import Footer from "@/components/footer";
import ProrationPreview from "@/components/proration-preview";
import { GracePeriodManager } from "@/components/grace-period-manager";
import { CancellationStatus } from "@/components/cancellation-status";
import { AiUsageDisplay } from "@/components/AiUsageDisplay";
import type { SubscriptionPlan } from "@shared/schema";

// Stripe will be initialized dynamically after fetching the key from the backend

interface UserSubscription {
  id: number;
  userId: number;
  planId: number;
  stripeSubscriptionId: string | null;
  status: "active" | "cancelled" | "past_due" | "pending_cancellation" | "reactivated";
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancellationDate: string | null;
  gracePeriodEnd: string | null;
  reactivationCount: number | null;
  usageSnapshotAtCancellation: any;
  createdAt: string;
  updatedAt: string;
}

interface UsageStatus {
  currentTokens: number;
  currentMinutes: number;
  tokenLimit: number;
  transcriptionLimit: number;
  tokenUsagePercent: number;
  transcriptionUsagePercent: number;
  estimatedOverage: number;
  withinLimits: boolean;
}

function SubscriptionContent() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(
    null,
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [showProrationPreview, setShowProrationPreview] = useState(false);
  const [targetPlan, setTargetPlan] = useState<SubscriptionPlan | null>(null);

  // Fetch subscription plans
  const { data: plans = [] } = useQuery<SubscriptionPlan[]>({
    queryKey: ["/api/subscription/plans"],
  });

  // Fetch current subscription
  const { data: currentSubscription } = useQuery<{
    subscription: UserSubscription;
    plan: SubscriptionPlan;
  }>({
    queryKey: ["/api/subscription/current"],
  });

  // Fetch usage status
  const { data: usageStatus } = useQuery<UsageStatus>({
    queryKey: ["/api/subscription/usage"],
  });

  // Fetch billing history
  const { data: billingHistory = [] } = useQuery<
    Array<{
      id: number;
      amount: number;
      description: string;
      date: string;
      status: string;
      type: "subscription" | "overage";
    }>
  >({
    queryKey: ["/api/subscription/billing-history"],
  });

  const stripe = useStripe();
  const elements = useElements();

  const createSubscriptionMutation = useMutation({
    mutationFn: async ({
      planId,
      paymentMethodId,
    }: {
      planId: number;
      paymentMethodId: string;
    }) => {
      const response = await apiRequest("/api/stripe/create-subscription", {
        method: "POST",
        body: JSON.stringify({ planId, paymentMethodId }),
      });
      return response;
    },
    onSuccess: (data) => {
      toast({
        title: "Subscription Created",
        description: "Your subscription has been activated successfully!",
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/subscription/current"],
      });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/usage"] });
      setSelectedPlan(null);
    },
    onError: (error: any) => {
      toast({
        title: "Subscription Failed",
        description: error.message || "Failed to create subscription",
        variant: "destructive",
      });
    },
  });

  const cancelSubscriptionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/stripe/cancel-subscription", {
        method: "POST",
      });
      return response;
    },
    onSuccess: (data) => {
      toast({
        title: "Subscription Cancelled",
        description: data.message || `Your subscription will end on ${new Date(data.accessUntil).toLocaleDateString()}`,
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/subscription/current"],
      });
    },
    onError: (error: any) => {
      toast({
        title: "Cancellation Failed",
        description: error.message || "Failed to cancel subscription",
        variant: "destructive",
      });
    },
  });

  // Reactivate subscription mutation
  const reactivateSubscriptionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("/api/subscription/reactivate", {
        method: "POST",
      });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Subscription Reactivated",
        description: data.message || "Your subscription has been reactivated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/current"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/usage"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reactivate subscription",
        variant: "destructive",
      });
    },
  });

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    // If user has an existing subscription, show proration preview for plan changes
    if (currentSubscription && currentSubscription.plan.id !== plan.id) {
      setTargetPlan(plan);
      setShowProrationPreview(true);
      return;
    }

    // For new subscriptions or same plan, proceed with normal checkout
    console.log("Setting selected plan:", plan);
    localStorage.setItem("selectedPlan", JSON.stringify(plan));
    console.log("Navigating to checkout with plan ID:", plan.id);
    setLocation(`/checkout/${plan.id}`);
    console.log("Navigation complete");
  };

  const handleProrationConfirm = () => {
    setShowProrationPreview(false);
    setTargetPlan(null);
    queryClient.invalidateQueries({ queryKey: ["/api/subscription/current"] });
    queryClient.invalidateQueries({ queryKey: ["/api/subscription/usage"] });
    toast({
      title: "Plan Updated",
      description: "Your subscription has been updated successfully!",
    });
  };

  const handleProrationCancel = () => {
    setShowProrationPreview(false);
    setTargetPlan(null);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements || !selectedPlan) {
      console.log("Missing requirements:", {
        stripe: !!stripe,
        elements: !!elements,
        selectedPlan: !!selectedPlan,
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Get setup intent
      const setupResponse = await apiRequest("/api/stripe/setup-intent", {
        method: "POST",
      });
      const { clientSecret } = setupResponse;

      const cardElement = elements.getElement(CardElement);
      if (!cardElement) throw new Error("Card element not found");

      // Confirm payment method
      const { error: confirmError, setupIntent } =
        await stripe.confirmCardSetup(clientSecret, {
          payment_method: {
            card: cardElement,
          },
        });

      if (confirmError) {
        throw confirmError;
      }

      // Create subscription
      await createSubscriptionMutation.mutateAsync({
        planId: selectedPlan.id,
        paymentMethodId: setupIntent.payment_method as string,
      });
    } catch (error: any) {
      toast({
        title: "Payment Failed",
        description: error.message || "Failed to process payment",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getCurrentPlanIcon = (planName: string) => {
    switch (planName.toLowerCase()) {
      case "free":
        return Star;
      case "starter":
        return Zap;
      case "premium":
        return Crown;
      case "enterprise":
        return Building;
      default:
        return Star;
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price);
  };

  const cardElementOptions = {
    style: {
      base: {
        fontSize: "16px",
        color: "#424770",
        "::placeholder": {
          color: "#aab7c4",
        },
      },
      invalid: {
        color: "#9e2146",
      },
    },
  };

  // Handle plan selection and show proration preview
  const handlePlanChange = async (plan: SubscriptionPlan) => {
    if (!currentSubscription) return;

    setTargetPlan(plan);
    setShowProrationPreview(true);
  };

  // Check for proration setup completion on component mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const prorationSetup = urlParams.get('proration_setup');
    const fromPlanId = urlParams.get('from');
    const toPlanId = urlParams.get('to');

    if (prorationSetup === 'complete' && fromPlanId && toPlanId && plans.length > 0) {
      // Find the target plan and trigger proration preview
      const targetPlan = plans.find(p => p.id === parseInt(toPlanId));
      if (targetPlan && currentSubscription) {
        setSelectedPlan(targetPlan);
        setShowProrationPreview(true);

        // Clean up URL parameters
        const newUrl = window.location.pathname;
        window.history.replaceState({}, document.title, newUrl);

        toast({
          title: "Payment Method Added",
          description: "You can now complete your plan change with the newly added payment method.",
        });
      }
    }
  }, [plans, currentSubscription, toast, setSelectedPlan, setShowProrationPreview]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Manage Your Subscription
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300">
              Track usage, upgrade plans, and manage your Try Roy subscription
            </p>
          </div>

          {/* Current Subscription & Usage */}
          {currentSubscription && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Current Plan */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                      {(() => {
                        const Icon = getCurrentPlanIcon(
                          currentSubscription.plan.name,
                        );
                        return (
                          <Icon className="w-5 h-5 text-blue-600 dark:text-blue-300" />
                        );
                      })()}
                    </div>
                    Current Plan: {currentSubscription.plan.displayName}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-2xl font-bold">
                        {currentSubscription.plan.name === "free"
                          ? "Free"
                          : currentSubscription.plan.name === "starter"
                            ? "$9.99/month"
                            : currentSubscription.plan.name === "premium"
                              ? "$24.99/month"
                              : currentSubscription.plan.name === "enterprise"
                                ? "Custom"
                                : "Free"}
                      </span>
                      <Badge
                        variant={
                          currentSubscription.subscription.status === "active"
                            ? "default"
                            : "destructive"
                        }
                      >
                        {currentSubscription.subscription.status}
                      </Badge>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Billing Period</span>
                        <span>
                          {new Date(
                            currentSubscription.subscription.currentPeriodStart,
                          ).toLocaleDateString()}{" "}
                          -
                          {new Date(
                            currentSubscription.subscription.currentPeriodEnd,
                          ).toLocaleDateString()}
                        </span>
                      </div>

                      {currentSubscription.subscription.cancellationDate && (
                        <Alert>
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            Your subscription will end on{" "}
                            {new Date(
                              currentSubscription.subscription.currentPeriodEnd,
                            ).toLocaleDateString()}
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>

                    {currentSubscription.subscription.status === "active" &&
                      !currentSubscription.subscription.cancellationDate &&
                      currentSubscription.plan.name !== "free" && (
                        <Button
                          variant="outline"
                          onClick={() => cancelSubscriptionMutation.mutate()}
                          disabled={cancelSubscriptionMutation.isPending}
                          className="w-full"
                        >
                          {cancelSubscriptionMutation.isPending
                            ? "Cancelling..."
                            : "Cancel Subscription"}
                        </Button>
                      )}
                  </div>
                </CardContent>
              </Card>

              {/* AI Usage Display - Comprehensive Token & Transcription Tracking */}
              <AiUsageDisplay showTitle={true} compact={false} />
            </div>
          )}

          {/* Cancellation Status */}
          {currentSubscription && currentSubscription.subscription.status === 'pending_cancellation' && (
            <div className="mb-8">
              <CancellationStatus
                subscription={{
                  status: currentSubscription.subscription.status,
                  currentPeriodEnd: currentSubscription.subscription.currentPeriodEnd,
                  gracePeriodEnd: currentSubscription.subscription.gracePeriodEnd,
                  cancellationDate: currentSubscription.subscription.cancellationDate,
                  usageSnapshotAtCancellation: currentSubscription.subscription.usageSnapshotAtCancellation
                }}
                onReactivate={() => reactivateSubscriptionMutation.mutate()}
                isReactivating={reactivateSubscriptionMutation.isPending}
              />
            </div>
          )}

          {/* Grace Period Management */}
          {currentSubscription && (
            <div className="mb-8">
              <GracePeriodManager
                currentSubscription={currentSubscription}
                onReactivationSuccess={() => {
                  queryClient.invalidateQueries({ queryKey: ['/api/subscription/current'] });
                  queryClient.invalidateQueries({ queryKey: ['/api/subscription/usage'] });
                  toast({
                    title: "Subscription Reactivated",
                    description: "Your subscription has been successfully reactivated with your previous usage restored.",
                  });
                }}
                onCancellationSuccess={() => {
                  queryClient.invalidateQueries({ queryKey: ['/api/subscription/current'] });
                  toast({
                    title: "Subscription Cancelled with Grace Period",
                    description: "Your subscription has been cancelled but you can reactivate it during the grace period.",
                  });
                }}
              />
            </div>
          )}

          {/* Available Plans */}
          <div className="mb-8">
            <h2 className="text-4xl font-bold text-center mb-4 bg-gradient-to-r from-slate-900 via-purple-800 to-blue-800 bg-clip-text text-transparent">
              Simple Plans for Everyone
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto text-center mb-16 leading-relaxed">
              Start free and unlock more powerful features as you need them
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 max-w-7xl mx-auto">
              {plans
                .sort((a, b) => {
                  const order = {
                    free: 0,
                    starter: 1,
                    premium: 2,
                    enterprise: 3,
                  };
                  return (
                    order[a.name as keyof typeof order] -
                    order[b.name as keyof typeof order]
                  );
                })
                .map((plan) => {
                  const Icon = getCurrentPlanIcon(plan.name);
                  const isCurrentPlan =
                    currentSubscription?.plan.id === plan.id;
                  const planFeatures =
                    plan.name === "free"
                      ? [
                          "Talk and get text instantly",
                          "Record voice in your browser",
                          "Your data stays secure",
                          "Save your conversations",
                          "Perfect for trying things out",
                          "Basic chat with documents",
                          "Works on any device",
                        ]
                      : plan.name === "starter"
                        ? [
                            "Everything in Free plan",
                            "Upload audio & video files",
                            "10 hours of transcription monthly",
                            "Enhanced AI capabilities",
                            "Chat with your documents",
                            "Create study materials",
                            "Quiz yourself on any topic",
                            "Make flashcards automatically",
                            "Generate smart summaries",
                            "Turn content into emails",
                            "Create custom templates",
                            "Mobile-friendly interface",
                            "Export in multiple formats",
                            "Fast processing speed",
                          ]
                        : plan.name === "premium"
                          ? [
                              "Everything in Starter plan",
                              "40 hours of transcription monthly",
                              "Advanced AI capabilities",
                              "Advanced quiz generation",
                              "Comprehensive study tools",
                              "Organize with folders",
                              "Track your learning progress",
                              "Priority customer support",
                              "Faster processing speeds",
                              "Advanced customization options",
                            ]
                          : [
                              "Everything in Premium plan",
                              "Unlimited transcription",
                              "Maximum AI capabilities",
                              "Team collaboration tools",
                              "Advanced security features",
                              "Analytics and reporting",
                              "Custom integrations",
                              "Personal account manager",
                              "Priority technical support",
                              "Custom billing and contracts",
                            ];

                  return (
                    <div
                      key={plan.id}
                      className={`group hover:-translate-y-1 transition-all duration-300 ${plan.name === "premium" ? "lg:scale-[1.02]" : ""}`}
                    >
                      <Card
                        className={`relative overflow-hidden h-full min-h-[550px] lg:min-h-[580px] transition-all duration-500 ${
                          plan.name === "premium"
                            ? "bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white shadow-2xl border-0 ring-2 ring-blue-500/50"
                            : "bg-white/80 backdrop-blur-sm border-slate-200/60 hover:shadow-2xl"
                        }`}
                      >
                        {/* Background for popular plan */}
                        {plan.name === "premium" && (
                          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20" />
                        )}

                        {/* Hover gradient overlay for non-popular plans */}
                        {plan.name !== "premium" && (
                          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/0 to-purple-50/0 group-hover:from-blue-50/70 group-hover:to-purple-50/70 transition-all duration-500"></div>
                        )}

                        <CardContent className="p-6 lg:p-8 relative z-10 flex flex-col h-full">
                          <div className="text-center mb-6 lg:mb-8">
                            {/* Plan icon */}
                            <div
                              className={`w-12 h-12 lg:w-16 lg:h-16 mx-auto mb-3 lg:mb-4 rounded-2xl flex items-center justify-center shadow-lg hover:scale-110 hover:rotate-1 transition-transform duration-300 ${
                                plan.name === "premium"
                                  ? "bg-white text-blue-600"
                                  : "bg-gradient-to-br from-blue-500 to-purple-600 text-white"
                              }`}
                            >
                              <Icon className="h-6 w-6 lg:h-8 lg:w-8" />
                            </div>

                            <h3
                              className={`text-xl lg:text-2xl font-bold mb-2 ${plan.name === "premium" ? "text-white" : "text-slate-900"}`}
                            >
                              {plan.displayName}
                            </h3>

                            <div
                              className={`text-3xl lg:text-4xl font-bold mb-1 ${plan.name === "premium" ? "text-white" : "text-slate-900"}`}
                            >
                              {plan.name === "free"
                                ? "Free"
                                : plan.name === "starter"
                                  ? "$9.99"
                                  : plan.name === "premium"
                                    ? "$24.99"
                                    : "Custom"}
                            </div>

                            <div
                              className={`text-sm ${plan.name === "premium" ? "text-blue-100" : "text-slate-500"}`}
                            >
                              {plan.name === "enterprise"
                                ? "Contact us"
                                : plan.name === "free"
                                  ? "Forever"
                                  : "per month"}
                            </div>
                          </div>

                          <ul className="space-y-2 lg:space-y-2.5 mb-6 lg:mb-8 flex-1">
                            {planFeatures.map((feature, featureIndex) => (
                              <li
                                key={featureIndex}
                                className="flex items-center"
                              >
                                <div
                                  className={`mr-3 h-4 w-4 lg:h-5 lg:w-5 rounded-full flex items-center justify-center hover:scale-125 transition-transform duration-200 ${
                                    plan.name === "premium"
                                      ? "bg-white text-blue-600"
                                      : "bg-emerald-100"
                                  }`}
                                >
                                  <Check
                                    className={`h-2.5 w-2.5 lg:h-3 lg:w-3 ${
                                      plan.name === "premium"
                                        ? "text-blue-600"
                                        : "text-emerald-600"
                                    }`}
                                  />
                                </div>
                                <span
                                  className={`${plan.name === "premium" ? "text-white" : "text-slate-700"} text-sm lg:text-base leading-relaxed`}
                                >
                                  {feature}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <div className="hover:scale-[1.02] active:scale-[0.98] transition-transform duration-200">
                            {isCurrentPlan ? (
                              <Button
                                disabled
                                className="w-full font-semibold py-2.5 lg:py-3 text-sm lg:text-base"
                              >
                                Current Plan
                              </Button>
                            ) : plan.name === "enterprise" ? (
                              <Button
                                onClick={() =>
                                  (window.location.href = "/contact")
                                }
                                className="w-full font-semibold py-2.5 lg:py-3 text-sm lg:text-base transition-all duration-300 group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 group-hover:text-white"
                                variant="outline"
                                size="lg"
                              >
                                Contact Sales
                              </Button>
                            ) : plan.name === "premium" ? (
                              <Button
                                onClick={() => handleSubscribe(plan)}
                                disabled={isProcessing}
                                className="w-full font-semibold py-2.5 lg:py-3 text-sm lg:text-base transition-all duration-300 bg-white text-blue-600 hover:bg-blue-50 shadow-lg"
                                variant="secondary"
                                size="lg"
                              >
                                {isProcessing && selectedPlan?.id === plan.id
                                  ? "Processing..."
                                  : `Upgrade to ${plan.displayName}`}
                              </Button>
                            ) : plan.name === "free" ? null : (
                              <Button
                                onClick={() => handleSubscribe(plan)}
                                disabled={isProcessing}
                                className="w-full font-semibold py-2.5 lg:py-3 text-sm lg:text-base transition-all duration-300 group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 group-hover:text-white"
                                variant="default"
                                size="lg"
                              >
                                {isProcessing && selectedPlan?.id === plan.id
                                  ? "Processing..."
                                  : `Upgrade to ${plan.displayName}`}
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Billing History */}
          {billingHistory.length > 0 && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Billing History
                </CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                  View your subscription payments and usage charges
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {billingHistory.slice(0, 8).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-full ${
                          item.type === "subscription" 
                            ? "bg-blue-100 dark:bg-blue-900" 
                            : "bg-orange-100 dark:bg-orange-900"
                        }`}>
                          {item.type === "subscription" ? (
                            <CreditCard className="w-4 h-4 text-blue-600 dark:text-blue-300" />
                          ) : (
                            <DollarSign className="w-4 h-4 text-orange-600 dark:text-orange-300" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-gray-900 dark:text-gray-100">
                              {item.description}
                            </p>
                            {item.type === "overage" && (
                              <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                                Usage Overage
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-4 mt-1">
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {new Date(item.date).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                timeZone: 'UTC'
                              })}
                            </p>
                            <p className="text-xs text-gray-400 dark:text-gray-500">
                              {new Date(item.date).toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                                timeZone: 'UTC'
                              })} UTC
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-lg text-gray-900 dark:text-gray-100">
                          {formatPrice(item.amount / 100)}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge
                            variant={
                              item.status === "paid" 
                                ? "default" 
                                : item.status === "pending"
                                ? "secondary"
                                : "destructive"
                            }
                            className="text-xs"
                          >
                            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                          </Badge>
                          {item.type === "subscription" && (
                            <span className="text-xs text-gray-400">
                              Recurring
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {billingHistory.length === 0 && (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium mb-2">No billing history yet</p>
                      <p className="text-sm">Your subscription payments and usage charges will appear here</p>
                    </div>
                  )}
                  
                  {billingHistory.length > 8 && (
                    <div className="text-center pt-4 border-t border-gray-200 dark:border-gray-700">
                      <Button variant="outline" size="sm" className="gap-2">
                        <Calendar className="w-4 h-4" />
                        View Complete History ({billingHistory.length} total)
                      </Button>
                    </div>
                  )}
                  
                  {billingHistory.length > 0 && (
                    <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                        <div className="text-sm">
                          <p className="font-medium text-blue-900 dark:text-blue-100 mb-1">
                            Billing Information
                          </p>
                          <ul className="text-blue-700 dark:text-blue-300 space-y-1">
                            <li>• Subscription charges are processed monthly in advance</li>
                            <li>• Usage overage charges are billed at the end of each billing cycle</li>
                            <li>• All times shown in UTC for consistency</li>
                            <li>• Download detailed invoices from your Stripe customer portal</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Payment Form */}
          {selectedPlan && (
            <Card className="max-w-md mx-auto">
              <CardHeader>
                <CardTitle>
                  Payment Details for {selectedPlan.displayName}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePaymentSubmit} className="space-y-4">
                  <div className="p-3 border rounded-lg">
                    <CardElement options={cardElementOptions} />
                  </div>

                  <div className="text-sm text-gray-600">
                    <p>
                      Your subscription to {selectedPlan.displayName} will begin
                      immediately.
                    </p>
                    <p className="mt-2">
                      You'll be charged {formatPrice(selectedPlan.price / 100)}{" "}
                      per month.
                    </p>
                  </div>

                  {/* Test Card Information */}
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-medium text-blue-900 mb-2">
                      Test Mode - Use These Cards:
                    </h4>
                    <div className="space-y-1 text-sm text-blue-800">
                      <p>
                        <strong>Success:</strong> 4242 4242 4242 4242
                      </p>
                      <p>
                        <strong>Declined:</strong> 4000 0000 0000 0002
                      </p>
                      <p>
                        <strong>Expired:</strong> 4000 0000 0000 0069
                      </p>
                      <p>
                        <strong>Any future date & any CVC</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedPlan(null)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isProcessing}
                      className="flex-1"
                    >
                      {isProcessing ? "Processing..." : "Subscribe Now"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Proration Preview Modal */}
      {showProrationPreview && currentSubscription && targetPlan && (
        <ProrationPreview
          currentPlan={currentSubscription.plan}
          targetPlan={targetPlan}
          onConfirm={handleProrationConfirm}
          onCancel={handleProrationCancel}
        />
      )}

      <Footer />
    </div>
  );
}

export default function Subscription() {
  const [stripeInstance, setStripeInstance] = useState<any>(null);
  const { data: stripeConfig } = useQuery<{ publishableKey: string }>({
    queryKey: ["/api/stripe/config"],
  });

  // Initialize Stripe when config is available
  useEffect(() => {
    if (stripeConfig?.publishableKey && !stripeInstance) {
      console.log(
        "Initializing Stripe with key:",
        stripeConfig.publishableKey.substring(0, 20) + "...",
      );
      loadStripe(stripeConfig.publishableKey).then((stripe) => {
        setStripeInstance(stripe);
      });
    }
  }, [stripeConfig, stripeInstance]);

  // Show loading while fetching Stripe configuration or initializing Stripe
  if (!stripeConfig || !stripeInstance) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-white">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading payment system...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <Elements stripe={stripeInstance}>
      <SubscriptionContent />
    </Elements>
  );
}