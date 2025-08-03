import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useLocation } from "wouter";
import {
  Calculator,
  TrendingUp,
  TrendingDown,
  InfoIcon,
  CheckCircle,
  Clock,
  DollarSign,
  X,
  Calendar,
  AlertTriangle,
  CreditCard,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { format } from "date-fns";

// Initialize Stripe - we'll get the key from the existing config
let stripePromise: Promise<any> | null = null;

interface ProrationPreviewProps {
  currentPlan: {
    id: number;
    name: string;
    displayName: string;
    price: number;
  };
  targetPlan: {
    id: number;
    name: string;
    displayName: string;
    price: number;
  };
  onConfirm?: () => void;
  onCancel?: () => void;
}

interface PaymentMethod {
  id: string;
  card: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
  };
}

interface ProrationPreview {
  fromPlan: string;
  toPlan: string;
  prorationAmount: number;
  effectiveDate: string;
  nextBillingDate: string;
  creditsApplied?: number;
  isUpgrade: boolean;
  isDowngrade: boolean;
  description: string;
  // Enhanced timing details
  daysUsed?: number;
  daysRemaining?: number;
  totalDays?: number;
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  breakdown?: {
    originalPlan: {
      name: string;
      monthlyRate: number;
      dailyRate: number;
    };
    newPlan: {
      name: string;
      monthlyRate: number;
      dailyRate: number;
    };
    priceDifferencePerDay: number;
    calculation: string;
  };
}

export default function ProrationPreview({
  currentPlan,
  targetPlan,
  onConfirm,
  onCancel,
}: ProrationPreviewProps) {
  const { toast } = useToast();
  const [preview, setPreview] = useState<ProrationPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<string>("");
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);
  const [showPaymentMethodChange, setShowPaymentMethodChange] = useState(false);
  const [showAddPaymentMethod, setShowAddPaymentMethod] = useState(false);
  const [addingPaymentMethod, setAddingPaymentMethod] = useState(false);
  const [stripeKey, setStripeKey] = useState<string>("");

  const calculateProration = async () => {
    try {
      setCalculating(true);

      // Enhanced payment method validation for upgrades
      const isUpgrade = targetPlan.price > currentPlan.price;

      if (isUpgrade) {
        try {
          const paymentStatusResponse = await apiRequest(
            "/api/user/payment-method/status",
          );

          if (!paymentStatusResponse.hasPaymentMethod) {
            // Show enhanced payment setup modal with clear guidance
            setShowAddPaymentMethod(true);
            toast({
              title: "Payment Method Required",
              description: `To upgrade to ${targetPlan.displayName}, please add a payment method first.`,
              variant: "default",
            });
            return;
          }
        } catch (paymentError: any) {
          console.error("Error checking payment method status:", paymentError);

          // If payment method check fails, show user-friendly error
          toast({
            title: "Unable to Verify Payment Method",
            description:
              "Please ensure you have a valid payment method before upgrading.",
            variant: "destructive",
          });
          setShowAddPaymentMethod(true);
          return;
        }
      }

      // Proceed with proration calculation
      const response = await apiRequest("/api/user/proration/preview", {
        method: "POST",
        body: JSON.stringify({
          fromPlanId: currentPlan.id.toString(),
          toPlanId: targetPlan.id.toString(),
        }),
      });

      setPreview(response.preview);
    } catch (error: any) {
      console.error("Error calculating proration:", error);
      toast({
        title: "Calculation Failed",
        description: error.message || "Failed to calculate proration preview",
        variant: "destructive",
      });
    } finally {
      setCalculating(false);
    }
  };

  const loadStripeConfig = async () => {
    try {
      const response = await apiRequest("/api/stripe/config");
      setStripeKey(response.publishableKey);
      if (!stripePromise && response.publishableKey) {
        stripePromise = loadStripe(response.publishableKey);
      }
    } catch (error: any) {
      console.error("Error loading Stripe config:", error);
    }
  };

  const loadPaymentMethods = async () => {
    try {
      setLoadingPaymentMethods(true);
      const response = await apiRequest("/api/stripe/payment-methods");
      setPaymentMethods(response.paymentMethods);

      // Select the first payment method by default
      if (response.paymentMethods.length > 0) {
        setSelectedPaymentMethod(response.paymentMethods[0].id);
      }
    } catch (error: any) {
      console.error("Error loading payment methods:", error);
      toast({
        title: "Error Loading Payment Methods",
        description: error.message || "Failed to load payment methods",
        variant: "destructive",
      });
    } finally {
      setLoadingPaymentMethods(false);
    }
  };

  const handleConfirmChange = async () => {
    if (!preview) return;

    try {
      setLoading(true);

      // Enhanced payment method validation for upgrades
      const isUpgrade = targetPlan.price > currentPlan.price;
      if (isUpgrade) {
        try {
          const paymentStatusResponse = await apiRequest(
            "/api/user/payment-method/status",
          );
          if (!paymentStatusResponse.hasPaymentMethod) {
            toast({
              title: "Payment Method Required",
              description:
                "Please add a payment method before upgrading your plan.",
              variant: "destructive",
            });
            setShowAddPaymentMethod(true);
            setLoading(false);
            return;
          }
        } catch (paymentError: any) {
          console.error("Error verifying payment method:", paymentError);
          toast({
            title: "Payment Verification Failed",
            description:
              "Unable to verify payment method. Please try again later.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }
      }

      // Apply the subscription change with proration
      const response = await apiRequest("/api/user/subscription/change", {
        method: "POST",
        body: JSON.stringify({
          newPlanId: targetPlan.id,
          confirmProration: true,
        }),
      });

      console.log("Subscription change response:", response);

      // Handle cases where Stripe subscription needs to be recreated
      if (response.requiresNewSubscription) {
        toast({
          title: "Plan Updated",
          description: `Your plan has been updated to ${targetPlan.displayName}. A new subscription will be created for future billing cycles.`,
          variant: "default",
        });
      } else {
        // Normal proration case
        const prorationMessage = preview.isUpgrade
          ? `You've been charged $${Math.abs(preview.prorationAmount).toFixed(2)} for the remaining billing period.`
          : preview.isDowngrade
            ? `You'll receive $${Math.abs(preview.prorationAmount).toFixed(2)} credit on your next bill.`
            : "No additional charges apply.";

        toast({
          title: "Plan Changed Successfully",
          description: `Your plan has been updated to ${targetPlan.displayName}. ${prorationMessage}`,
          variant: "default",
        });
      }

      // Call the onConfirm callback to update parent component
      if (onConfirm) {
        onConfirm();
      }
    } catch (error: any) {
      console.error("Error applying subscription change:", error);

      // Handle payment method required scenario
      if (error.requiresPaymentMethod) {
        toast({
          title: "Payment Method Required",
          description: `To upgrade to ${targetPlan.displayName}, please add a payment method first. You'll be charged $${error.upgradeAmount.toFixed(2)} for the upgrade.`,
          variant: "destructive",
        });

        // Redirect to payment method setup
        if (onCancel) {
          onCancel(); // Close modal first
        }
        // Could redirect to payment setup page
        window.location.href = `/subscription?setup=payment&plan=${error.newPlanId}`;
        return;
      }

      toast({
        title: "Plan Change Failed",
        description:
          error.message ||
          "Failed to change subscription plan. Please try again or contact support.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getChangeIcon = () => {
    if (!preview) return <Calculator className="h-5 w-5" />;

    if (preview.isUpgrade) {
      return <TrendingUp className="h-5 w-5 text-green-600" />;
    } else if (preview.isDowngrade) {
      return <TrendingDown className="h-5 w-5 text-orange-600" />;
    } else {
      return <Calculator className="h-5 w-5 text-blue-600" />;
    }
  };

  const getChangeType = () => {
    if (!preview) return "Plan Change";

    if (preview.isUpgrade) return "Upgrade";
    if (preview.isDowngrade) return "Downgrade";
    return "Plan Change";
  };

  const getProrationDisplay = () => {
    if (!preview) return null;

    if (preview.prorationAmount > 0) {
      return (
        <div className="text-green-600">
          <span className="text-2xl font-bold">
            +${(preview.prorationAmount / 100).toFixed(2)}
          </span>
          <p className="text-sm">Additional charge today</p>
        </div>
      );
    } else if (preview.prorationAmount < 0) {
      return (
        <div className="text-blue-600">
          <span className="text-2xl font-bold">
            ${(Math.abs(preview.prorationAmount) / 100).toFixed(2)}
          </span>
          <p className="text-sm">Credit applied to your account</p>
        </div>
      );
    } else {
      return (
        <div className="text-gray-600">
          <span className="text-2xl font-bold">$0.00</span>
          <p className="text-sm">No additional charge</p>
        </div>
      );
    }
  };

  // Enhanced payment method guidance component
  const PaymentMethodGuidance = () => {
    const [, setLocation] = useLocation();

    const handleGoToCheckout = () => {
      try {
        // Save target plan for checkout with error handling
        localStorage.setItem("selectedPlan", JSON.stringify(targetPlan));
        localStorage.setItem(
          "upgradeContext",
          JSON.stringify({
            fromPlan: currentPlan,
            toPlan: targetPlan,
            upgradeAmount: (
              (targetPlan.price - currentPlan.price) /
              100
            ).toFixed(2),
            timestamp: Date.now(),
          }),
        );

        // Save proration data for checkout page to display prorated amount
        if (preview) {
          localStorage.setItem(
            "prorationData",
            JSON.stringify({
              prorationAmount: preview.prorationAmount,
              isUpgrade: preview.isUpgrade,
              fromPlan: preview.fromPlan,
              toPlan: preview.toPlan,
              description: preview.description,
            }),
          );
        }

        setLocation(`/checkout/${targetPlan.id}`);
      } catch (error) {
        console.error("Error saving checkout context:", error);
        toast({
          title: "Navigation Error",
          description: "Unable to proceed to checkout. Please try again.",
          variant: "destructive",
        });
      }
    };

    const upgradeAmount = (
      (targetPlan.price - currentPlan.price) /
      100
    ).toFixed(2);

    return (
      <div className="space-y-4">
        <div className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <CreditCard className="h-8 w-8 text-blue-600" />
          </div>

          <h3 className="text-lg font-semibold">Payment Method Required</h3>

          <p className="text-gray-600 text-sm">
            To upgrade to <strong>{targetPlan.displayName}</strong>, you need to
            add a payment method first. This ensures we can process the upgrade
            charges securely.
          </p>
        </div>

        <Alert>
          <InfoIcon className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <p>
                <strong>Upgrade Cost:</strong> ${upgradeAmount}/month additional
              </p>
              <p>
                <strong>Today's Charge:</strong> Prorated amount for remaining
                billing days
              </p>
              <p>
                <strong>Security:</strong> Payment processed securely through
                Stripe
              </p>
            </div>
          </AlertDescription>
        </Alert>

        <div className="space-y-3">
          <Button onClick={handleGoToCheckout} className="w-full" size="lg">
            <CreditCard className="h-4 w-4 mr-2" />
            Add Payment Method & Continue Upgrade
          </Button>

          <Button
            variant="outline"
            onClick={() => setShowAddPaymentMethod(false)}
            className="w-full"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Plan Selection
          </Button>
        </div>

        <div className="text-xs text-gray-500 text-center space-y-1">
          <p>🔒 Secured by Stripe - Industry-leading payment security</p>
          <p>💳 We accept all major credit cards</p>
          <p>❌ Cancel anytime with no fees</p>
        </div>
      </div>
    );
  };

  // Calculate proration and load payment methods automatically when component loads
  useEffect(() => {
    calculateProration();
    loadStripeConfig();

    // Load payment methods for upgrades
    if (targetPlan.price > currentPlan.price) {
      loadPaymentMethods();
    }
  }, []);

  // Add Payment Method Form Component
  const AddPaymentMethodForm = () => {
    const stripe = useStripe();
    const elements = useElements();
    const [cardReady, setCardReady] = useState(false);
    const [cardError, setCardError] = useState<string>("");
    const [cardComplete, setCardComplete] = useState(false);
    const [elementsMounted, setElementsMounted] = useState(false);

    // Monitor elements mounting
    useEffect(() => {
      if (elements && stripe) {
        setElementsMounted(true);
      }
    }, [elements, stripe]);

    const handleAddPaymentMethod = async (event: React.FormEvent) => {
      event.preventDefault();

      if (!stripe) {
        toast({
          title: "Setup Error",
          description:
            "Stripe is not loaded. Please refresh the page and try again.",
          variant: "destructive",
        });
        return;
      }

      if (!elements) {
        toast({
          title: "Setup Error",
          description:
            "Payment form is not ready. Please refresh the page and try again.",
          variant: "destructive",
        });
        return;
      }

      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        toast({
          title: "Setup Error",
          description:
            "Card element is not available. Please refresh the page and try again.",
          variant: "destructive",
        });
        return;
      }

      if (!cardReady || !cardComplete) {
        toast({
          title: "Card Information Required",
          description:
            "Please complete all card information before proceeding.",
          variant: "destructive",
        });
        return;
      }

      if (cardError) {
        toast({
          title: "Card Validation Error",
          description: cardError,
          variant: "destructive",
        });
        return;
      }

      try {
        setAddingPaymentMethod(true);

        console.log("Creating setup intent for payment method...");

        // Create setup intent with better error handling
        let setupResponse;
        try {
          setupResponse = await apiRequest("/api/stripe/setup-intent", {
            method: "POST",
          });
        } catch (apiError: any) {
          console.error("API error creating setup intent:", apiError);
          throw new Error(
            "Failed to initialize payment processing. Please try again.",
          );
        }

        const { clientSecret } = setupResponse;

        if (!clientSecret) {
          throw new Error(
            "Invalid payment configuration. Please contact support.",
          );
        }

        console.log("Confirming setup intent with card...");

        // Double-check card element is still mounted and ready
        const cardElementCheck = elements.getElement(CardElement);
        if (!cardElementCheck) {
          throw new Error(
            "Payment form was unexpectedly reset. Please refresh and try again.",
          );
        }

        // Wait a brief moment to ensure element stability
        await new Promise((resolve) => setTimeout(resolve, 100));

        // Final element check before confirmation
        const finalCardElement = elements.getElement(CardElement);
        if (!finalCardElement) {
          throw new Error(
            "Payment form lost connection. Please try adding the payment method again.",
          );
        }

        // Confirm setup intent with card
        let confirmResult;
        try {
          confirmResult = await stripe.confirmCardSetup(clientSecret, {
            payment_method: {
              card: finalCardElement,
            },
          });
        } catch (networkError: any) {
          console.error("Network error during card setup:", networkError);
          throw new Error(
            "Network connection failed. Please check your internet connection and try again.",
          );
        }

        const { setupIntent, error } = confirmResult;

        if (error) {
          console.error("Stripe setup error details:", {
            code: error.code,
            message: error.message,
            type: error.type,
            decline_code: error.decline_code,
            full_error: error,
          });

          let errorMessage =
            error.message ||
            "An error occurred while processing your payment method.";

          // Provide user-friendly error messages for common issues
          if (error.code === "card_declined") {
            errorMessage =
              "Your card was declined. Please check your card details or try a different card.";
          } else if (error.code === "expired_card") {
            errorMessage =
              "Your card has expired. Please use a different card.";
          } else if (error.code === "incorrect_cvc") {
            errorMessage = "Your card security code is incorrect.";
          } else if (error.code === "incomplete_number") {
            errorMessage =
              "Your card number is incomplete. Please enter the full card number.";
          } else if (error.code === "incomplete_cvc") {
            errorMessage = "Your card security code is incomplete.";
          } else if (error.code === "incomplete_expiry") {
            errorMessage = "Your card expiry date is incomplete.";
          } else if (error.code === "processing_error") {
            errorMessage =
              "An error occurred while processing your card. Please try again.";
          } else if (error.type === "validation_error") {
            errorMessage = "Please check your card information and try again.";
          } else if (error.message && error.message.includes("incomplete")) {
            errorMessage =
              "Please complete all card information fields before proceeding.";
          }

          throw new Error(errorMessage);
        }

        if (setupIntent && setupIntent.status === "succeeded") {
          toast({
            title: "Payment Method Added",
            description: "Your payment method has been added successfully.",
          });

          // Reload payment methods to include the new one
          await loadPaymentMethods();

          // Close the add payment method form
          setShowAddPaymentMethod(false);
        }
      } catch (error: any) {
        console.error("Error adding payment method:", error);

        let errorTitle = "Failed to Add Payment Method";
        let errorDescription =
          error.message || "Failed to add payment method. Please try again.";

        // Handle specific Stripe element errors
        if (
          error.message &&
          error.message.includes(
            "could not retrieve data from the specified Element",
          )
        ) {
          errorTitle = "Payment Form Error";
          errorDescription =
            "The payment form encountered an issue. Please close this dialog and try again.";

          // Reset the form state to force re-initialization
          setCardReady(false);
          setCardComplete(false);
          setCardError("");

          // Close the add payment form to force user to restart
          setTimeout(() => {
            setShowAddPaymentMethod(false);
          }, 2000);
        } else if (
          error.message &&
          error.message.includes("form was unexpectedly reset")
        ) {
          errorTitle = "Payment Form Reset";
          errorDescription =
            "The payment form was reset. Please try adding your payment method again.";

          // Close the form to force restart
          setTimeout(() => {
            setShowAddPaymentMethod(false);
          }, 1500);
        }

        toast({
          title: errorTitle,
          description: errorDescription,
          variant: "destructive",
        });
      } finally {
        setAddingPaymentMethod(false);
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-medium text-blue-900">Add New Payment Method</h4>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAddPaymentMethod(false)}
            disabled={addingPaymentMethod}
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
        </div>

        <form onSubmit={handleAddPaymentMethod} className="space-y-4">
          {!elementsMounted ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-sm text-gray-600">
                Initializing secure payment form...
              </p>
            </div>
          ) : (
            <>
              <div
                className="p-3 border rounded-lg bg-white"
                key="card-element-container"
              >
                <CardElement
                  key="card-element"
                  options={{
                    style: {
                      base: {
                        fontSize: "16px",
                        color: "#424770",
                        fontFamily: "system-ui, -apple-system, sans-serif",
                        "::placeholder": {
                          color: "#aab7c4",
                        },
                      },
                      invalid: {
                        color: "#fa755a",
                        iconColor: "#fa755a",
                      },
                    },
                    hidePostalCode: false,
                  }}
                  onReady={() => {
                    console.log("CardElement ready in proration form");
                    setCardReady(true);
                    setCardComplete(false);
                    setCardError("");
                  }}
                  onChange={(event) => {
                    setCardComplete(event.complete);
                    setCardError(event.error?.message || "");
                    if (event.error) {
                      console.log("Card element error in proration form:", {
                        code: event.error.code,
                        message: event.error.message,
                        type: event.error.type,
                      });
                    } else {
                      console.log(
                        "Card element updated - complete:",
                        event.complete,
                        "empty:",
                        event.empty,
                      );
                    }
                  }}
                  onBlur={() => {
                    // Re-validate element is still mounted on blur
                    const element = elements?.getElement(CardElement);
                    if (!element) {
                      console.warn("CardElement lost after blur");
                      setCardReady(false);
                    }
                  }}
                  onFocus={() => {
                    // Re-validate element is still mounted on focus
                    const element = elements?.getElement(CardElement);
                    if (!element) {
                      console.warn("CardElement lost after focus");
                      setCardReady(false);
                    }
                  }}
                />
              </div>

              {!cardReady && (
                <div className="text-sm text-gray-500 text-center">
                  Loading payment form...
                </div>
              )}

              {cardError && (
                <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                  {cardError}
                </div>
              )}

              {cardReady && !cardComplete && !cardError && (
                <div className="text-sm text-blue-600 bg-blue-50 p-2 rounded">
                  Please complete all card information
                </div>
              )}

              {cardReady && cardComplete && !cardError && (
                <div className="text-sm text-green-600 bg-green-50 p-2 rounded">
                  Card information is valid
                </div>
              )}

              <div className="text-sm text-gray-600">
                <p>Your payment information is secured by Stripe.</p>
                <p>We don't store your card details on our servers.</p>
              </div>

              <div className="flex gap-3">
                <Button
                  type="submit"
                  disabled={
                    !stripe ||
                    !elements ||
                    !elementsMounted ||
                    !cardReady ||
                    !cardComplete ||
                    !!cardError ||
                    addingPaymentMethod
                  }
                  className="flex-1"
                >
                  {addingPaymentMethod ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  {addingPaymentMethod ? "Adding..." : "Add Payment Method"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddPaymentMethod(false)}
                  disabled={addingPaymentMethod}
                >
                  Cancel
                </Button>
              </div>
            </>
          )}
        </form>
      </div>
    );
  };

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onCancel?.()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            {getChangeIcon()}
            {getChangeType()} Preview
          </DialogTitle>
          <DialogDescription>
            Review the proration details for your plan change from{" "}
            {currentPlan.displayName} to {targetPlan.displayName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 overflow-y-auto flex-1 pr-2">
          {/* Plan Change Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg">
              <h3 className="font-medium text-sm text-gray-600">
                Current Plan
              </h3>
              <p className="text-lg font-semibold">{currentPlan.displayName}</p>
              <p className="text-sm text-gray-500">
                {currentPlan.price === 0
                  ? "Free"
                  : `$${(currentPlan.price / 100).toFixed(2)}/month`}
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-blue-50">
              <h3 className="font-medium text-sm text-gray-600">New Plan</h3>
              <p className="text-lg font-semibold">{targetPlan.displayName}</p>
              <p className="text-sm text-gray-500">
                {targetPlan.price === 0
                  ? "Free"
                  : `$${(targetPlan.price / 100).toFixed(2)}/month`}
              </p>
            </div>
          </div>

          {calculating ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Calculating proration...</p>
            </div>
          ) : preview ? (
            <div className="space-y-4">
              {/* Proration Amount */}
              <div className="text-center p-6 bg-gray-50 rounded-lg">
                <h3 className="text-lg font-medium mb-2">Proration Amount</h3>
                {getProrationDisplay()}
              </div>

              {/* Timing Information */}
              {preview.breakdown && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Billing Period Breakdown
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Days Used</p>
                      <p className="font-semibold">{preview.daysUsed} days</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Days Remaining</p>
                      <p className="font-semibold">
                        {preview.daysRemaining} days
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">Total Period</p>
                      <p className="font-semibold">{preview.totalDays} days</p>
                    </div>
                  </div>

                  
                </div>
              )}

              {/* Payment Method Selection for Upgrades */}
              {preview.isUpgrade && preview.prorationAmount > 0 && (
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h3 className="text-lg font-medium mb-3 flex items-center gap-2 text-blue-900">
                    <CreditCard className="h-5 w-5" />
                    Payment Method
                  </h3>

                  {loadingPaymentMethods ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
                      <p className="text-sm text-gray-600">
                        Loading payment methods...
                      </p>
                    </div>
                  ) : paymentMethods.length > 0 ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-blue-900">
                          You'll be charged $
                          {(Math.abs(preview.prorationAmount) / 100).toFixed(2)}{" "}
                          using:
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setShowPaymentMethodChange(!showPaymentMethodChange)
                          }
                          className="text-blue-700 border-blue-300 hover:bg-blue-50"
                        >
                          {showPaymentMethodChange
                            ? "Hide Options"
                            : "Change Payment Method"}
                        </Button>
                      </div>

                      {!showPaymentMethodChange && (
                        <div className="p-3 bg-white rounded border border-blue-200">
                          {paymentMethods.find(
                            (pm) => pm.id === selectedPaymentMethod,
                          ) && (
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-6 bg-gray-200 rounded flex items-center justify-center text-xs font-bold">
                                {paymentMethods
                                  .find((pm) => pm.id === selectedPaymentMethod)
                                  ?.card.brand.toUpperCase()}
                              </div>
                              <div>
                                <p className="font-medium">
                                  •••• •••• ••••{" "}
                                  {
                                    paymentMethods.find(
                                      (pm) => pm.id === selectedPaymentMethod,
                                    )?.card.last4
                                  }
                                </p>
                                <p className="text-xs text-gray-500">
                                  Expires{" "}
                                  {
                                    paymentMethods.find(
                                      (pm) => pm.id === selectedPaymentMethod,
                                    )?.card.exp_month
                                  }
                                  /
                                  {
                                    paymentMethods.find(
                                      (pm) => pm.id === selectedPaymentMethod,
                                    )?.card.exp_year
                                  }
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {showPaymentMethodChange && !showAddPaymentMethod && (
                        <div className="space-y-2">
                          {paymentMethods.map((method) => (
                            <label
                              key={method.id}
                              className={`flex items-center gap-3 p-3 rounded border cursor-pointer transition-colors ${
                                selectedPaymentMethod === method.id
                                  ? "border-blue-500 bg-blue-50"
                                  : "border-gray-200 bg-white hover:bg-gray-50"
                              }`}
                            >
                              <input
                                type="radio"
                                name="paymentMethod"
                                value={method.id}
                                checked={selectedPaymentMethod === method.id}
                                onChange={(e) =>
                                  setSelectedPaymentMethod(e.target.value)
                                }
                                className="text-blue-600"
                              />
                              <div className="w-8 h-6 bg-gray-200 rounded flex items-center justify-center text-xs font-bold">
                                {method.card.brand.toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <p className="font-medium">
                                  •••• •••• •••• {method.card.last4}
                                </p>
                                <p className="text-xs text-gray-500">
                                  Expires {method.card.exp_month}/
                                  {method.card.exp_year}
                                </p>
                              </div>
                            </label>
                          ))}

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowAddPaymentMethod(true)}
                            className="w-full mt-2 text-blue-700 border-blue-300 hover:bg-blue-50"
                          >
                            + Add New Payment Method
                          </Button>
                        </div>
                      )}

                      {showAddPaymentMethod && (
                        <div className="mt-4">
                          <PaymentMethodGuidance />
                        </div>
                      )}
                    </div>
                  ) : (
                    <Alert className="border-amber-200 bg-amber-50">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <AlertDescription className="text-amber-800">
                        <strong>Payment Method Required:</strong> You need to
                        add a payment method to upgrade your plan. You'll be
                        charged $
                        {(Math.abs(preview.prorationAmount) / 100).toFixed(2)}{" "}
                        for this upgrade.
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowAddPaymentMethod(true)}
                          className="ml-2 text-amber-700 border-amber-300 hover:bg-amber-50"
                        >
                          Add Payment Method
                        </Button>
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              {/* Payment Method Warning for Upgrades (fallback) */}
              {preview.isUpgrade &&
                preview.prorationAmount > 0 &&
                paymentMethods.length === 0 &&
                !loadingPaymentMethods && (
                  <Alert className="border-amber-200 bg-amber-50">
                    <CreditCard className="h-4 w-4 text-amber-600" />
                    <AlertDescription className="text-amber-800">
                      <strong>Payment Method Required:</strong> You'll be
                      charged $
                      {(Math.abs(preview.prorationAmount) / 100).toFixed(2)}{" "}
                      immediately for this upgrade. Please add a valid payment
                      method to continue.
                    </AlertDescription>
                  </Alert>
                )}

              {/* Billing Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 border rounded">
                  <div className="flex items-center gap-2 mb-1">
                    <Clock className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Effective Date</span>
                  </div>
                  <p className="text-sm">
                    {format(new Date(preview.effectiveDate), "PPP")}
                  </p>
                </div>
                <div className="p-3 border rounded">
                  <div className="flex items-center gap-2 mb-1">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Next Billing</span>
                  </div>
                  <p className="text-sm">
                    {format(new Date(preview.nextBillingDate), "PPP")}
                  </p>
                </div>
              </div>

              {/* Credits Applied */}
              {preview.creditsApplied && preview.creditsApplied > 0 && (
                <Alert>
                  <InfoIcon className="h-4 w-4" />
                  <AlertDescription>
                    ${preview.creditsApplied.toFixed(2)} in account credits will
                    be applied to this change.
                  </AlertDescription>
                </Alert>
              )}

              {/* Description */}
              <Alert>
                <InfoIcon className="h-4 w-4" />
                <AlertDescription>{preview.description}</AlertDescription>
              </Alert>

              {/* Upgrade Benefits or Downgrade Notice */}
              {preview.isUpgrade && (
                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    You'll immediately have access to all {targetPlan.name}{" "}
                    features after confirming this upgrade.
                  </AlertDescription>
                </Alert>
              )}

              {preview.isDowngrade && (
                <Alert className="border-orange-200 bg-orange-50">
                  <InfoIcon className="h-4 w-4 text-orange-600" />
                  <AlertDescription className="text-orange-800">
                    Some features may become unavailable after downgrading. Your
                    data will be preserved.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Unable to calculate proration preview</p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t flex-shrink-0">
          <Button
            onClick={handleConfirmChange}
            disabled={
              loading ||
              calculating ||
              !preview ||
              (preview?.isUpgrade &&
                preview?.prorationAmount > 0 &&
                !selectedPaymentMethod)
            }
            className="flex-1"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Processing...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                {preview?.isUpgrade &&
                preview?.prorationAmount > 0 &&
                !selectedPaymentMethod
                  ? "Select Payment Method"
                  : `Confirm ${getChangeType()}`}
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="flex-1"
          >
            Cancel
          </Button>
        </div>
      </DialogContent>

      {/* Enhanced Payment Method Modal */}
      <Dialog
        open={showAddPaymentMethod}
        onOpenChange={setShowAddPaymentMethod}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Payment Method Required
            </DialogTitle>
            <DialogDescription>
              Complete your upgrade to {targetPlan.displayName}
            </DialogDescription>
          </DialogHeader>
          <PaymentMethodGuidance />
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
