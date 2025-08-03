import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { CreditCard, AlertTriangle, Loader2, Check as CheckIcon } from 'lucide-react';

// Initialize Stripe - we'll get the key from the API
let stripePromise: Promise<any> | null = null;

const getStripe = async () => {
  if (!stripePromise) {
    try {
      const response = await apiRequest('/api/stripe/config');
      console.log('Initializing Stripe with key:', response.publishableKey);
      stripePromise = loadStripe(response.publishableKey);
    } catch (error) {
      console.error('Error loading Stripe config:', error);
      throw error;
    }
  }
  return stripePromise;
};

interface PaymentMethodSetupProps {
  planId?: number;
  upgradeAmount?: number;
  onSuccess?: () => void;
  onCancel?: () => void;
}

function PaymentMethodSetupForm({ 
  planId, 
  upgradeAmount, 
  onSuccess, 
  onCancel 
}: PaymentMethodSetupProps) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [setupComplete, setSetupComplete] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      return;
    }

    try {
      setLoading(true);

      // Create setup intent
      const { clientSecret } = await apiRequest('/api/stripe/setup-intent', {
        method: 'POST'
      });

      // Confirm setup intent with card
      const { setupIntent, error } = await stripe.confirmCardSetup(clientSecret, {
        payment_method: {
          card: cardElement,
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      if (setupIntent && setupIntent.status === 'succeeded') {
        setSetupComplete(true);

        // If this was for a specific plan upgrade, proceed with the upgrade
        if (planId && upgradeAmount) {
          // Check if we're in a proration context
          const prorationContext = sessionStorage.getItem('proration_context');

          if (prorationContext) {
            toast({
              title: "Payment Method Added",
              description: `Payment method saved successfully. You can now complete your plan change (charge: $${upgradeAmount ? upgradeAmount.toFixed(2) : '0.00'}).`,
            });
          } else {
            toast({
              title: "Payment Method Added",
              description: `Payment method saved successfully. You can now upgrade your plan (charge: $${upgradeAmount ? upgradeAmount.toFixed(2) : '0.00'}).`,
            });
          }
        } else {
          toast({
            title: "Payment Method Added",
            description: "Your payment method has been saved successfully.",
          });
        }

        // Call success callback
        if (onSuccess) {
          onSuccess();
        }
      }
    } catch (error: any) {
      console.error('Error setting up payment method:', error);
      toast({
        title: "Setup Failed",
        description: error.message || "Failed to set up payment method. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (setupComplete) {
    return (
      <Card className="max-w-md mx-auto">
        <CardContent className="p-6 text-center">
          <div className="flex justify-center mb-4">
            <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
              <CheckIcon className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <h3 className="text-lg font-semibold mb-2">Payment Method Added!</h3>
          <p className="text-gray-600 mb-4">
            Your payment method has been saved successfully.
          </p>
          {planId && upgradeAmount && (
            <p className="text-sm text-gray-500 mb-4">
              You can now proceed with your plan upgrade (${upgradeAmount.toFixed(2)} charge).
            </p>
          )}
          <div className="space-y-2">
            <Button 
              onClick={() => {
                const prorationContext = sessionStorage.getItem('proration_context');

                if (prorationContext) {
                  // Clear the context and return to subscription page with proration info
                  sessionStorage.removeItem('proration_context');
                  const context = JSON.parse(prorationContext);

                  // Return to subscription page to trigger proration preview again
                  window.location.href = `/subscription?proration_setup=complete&from=${context.currentPlan.id}&to=${context.targetPlan.id}`;
                } else if (onSuccess) {
                  onSuccess();
                } else {
                  window.location.href = '/subscription';
                }
              }} 
              className="w-full"
            >
              {(() => {
                const prorationContext = sessionStorage.getItem('proration_context');
                if (prorationContext) return 'Return to Plan Change';
                return planId ? 'Complete Upgrade' : 'Continue';
              })()}
            </Button>
            <Button variant="outline" onClick={onCancel} className="w-full">
              Done
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Add Payment Method
        </CardTitle>
      </CardHeader>
      <CardContent>
        {planId && upgradeAmount && (
          <Alert className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              A payment method is required to upgrade your plan. You'll be charged ${upgradeAmount.toFixed(2)} for the upgrade.
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-3 border rounded-md">
            <CardElement
              options={{
                style: {
                  base: {
                    fontSize: '16px',
                    color: '#424770',
                    '::placeholder': {
                      color: '#aab7c4',
                    },
                  },
                },
              }}
            />
          </div>

          <div className="flex space-x-3">
            <Button 
              type="submit" 
              disabled={!stripe || loading}
              className="flex-1"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {loading ? 'Setting up...' : 'Add Payment Method'}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </Button>
          </div>
        </form>

        <div className="mt-4 text-xs text-gray-500 text-center">
          <p>Your payment information is secured by Stripe.</p>
          <p>We don't store your card details on our servers.</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function PaymentMethodSetup(props: PaymentMethodSetupProps) {
  const [stripePromise, setStripePromise] = useState<Promise<any> | null>(null);

  useEffect(() => {
    const initializeStripe = async () => {
      try {
        const stripe = await getStripe();
        setStripePromise(stripe);
      } catch (error) {
        console.error("Failed to initialize Stripe:", error);
        // Handle error appropriately, maybe show an error message to the user
      }
    };

    initializeStripe();
  }, []);

  if (!stripePromise) {
    return <div>Loading...</div>; // Or a more informative loading state
  }

  return (
    <Elements stripe={stripePromise}>
      <PaymentMethodSetupForm {...props} />
    </Elements>
  );
}