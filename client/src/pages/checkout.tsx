import { useState, useEffect } from 'react';
import { useLocation, useRouter, useParams } from 'wouter';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, CreditCard, Shield, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

// Initialize Stripe
if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

interface Plan {
  id: number;
  name: string;
  displayName: string;
  price: number;
  stripePriceId: string;
  monthlyTokens: number;
  transcriptionHours: number;
  features: string[];
}

interface ProrationDetails {
  prorationAmount: number;
  isUpgrade: boolean;
  fromPlan: string;
  toPlan: string;
  description: string;
}

const CheckoutForm = ({ plan, proration }: { plan: Plan; proration?: ProrationDetails }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    try {
      const paymentElement = elements.getElement(PaymentElement);
      if (!paymentElement) throw new Error('Payment element not found');

      // Confirm setup intent to save payment method
      const { error: confirmError, setupIntent } = await stripe.confirmSetup({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/subscription?success=true`,
        },
        redirect: 'if_required',
      });

      if (confirmError) {
        throw confirmError;
      }

      // Check if this is a proration upgrade or new subscription
      const endpoint = proration ? '/api/stripe/upgrade-subscription' : '/api/stripe/create-subscription';
      const requestBody = proration 
        ? {
            planId: plan.id,
            paymentMethodId: setupIntent.payment_method,
            prorationAmount: proration.prorationAmount
          }
        : {
            planId: plan.id,
            paymentMethodId: setupIntent.payment_method,
          };

      // Create subscription or upgrade with proration
      const subscriptionData = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(requestBody),
      });

      console.log('Subscription creation response:', subscriptionData);

      if (subscriptionData && subscriptionData.subscription) {
        const title = proration ? "Subscription Upgraded!" : "Subscription Created!";
        const description = proration 
          ? `Successfully upgraded to ${plan.displayName}! You were charged only $${Math.abs(proration.prorationAmount).toFixed(2)} for the remaining billing period.`
          : `Welcome to ${plan.displayName}! Your subscription is now active.`;
        
        toast({
          title,
          description,
        });
        
        // Clear localStorage
        localStorage.removeItem('selectedPlan');
        localStorage.removeItem('prorationData');
        setLocation('/subscription?success=true');
      } else {
        throw new Error('Failed to process subscription - no subscription data received');
      }
    } catch (err: any) {
      console.error('Checkout error:', err);
      toast({
        title: "Payment Error",
        description: err.message || "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
        <PaymentElement 
          options={{
            layout: "tabs"
          }}
        />
      </div>
      
      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
        <Shield className="h-4 w-4" />
        <span>Your payment information is secure and encrypted</span>
      </div>

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => setLocation('/subscription')}
          className="flex-1"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Button
          type="submit"
          disabled={!stripe || isProcessing}
          className="flex-1"
        >
          {isProcessing ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
              Processing...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              {proration 
                ? `Pay $${Math.abs(proration.prorationAmount).toFixed(2)} (Prorated)`
                : `Subscribe for $${(plan.price / 100).toFixed(2)}/month`
              }
            </div>
          )}
        </Button>
      </div>
    </form>
  );
};

export default function Checkout() {
  const [location] = useLocation();
  const [, setLocation] = useLocation();
  const params = useParams();
  const [clientSecret, setClientSecret] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [proration, setProration] = useState<ProrationDetails | undefined>(undefined);
  const { toast } = useToast();

  useEffect(() => {
    console.log('Checkout page loaded with location:', location);
    console.log('URL params:', params);
    
    const fetchPlanAndCreateIntent = async () => {
      try {
        let planData = null;
        
        // Try to get plan from URL parameter first
        if (params.planId) {
          console.log('Plan ID from URL params:', params.planId);
          // Fetch plan details from API using the ID
          const plans = await apiRequest('/api/subscription/plans');
          planData = plans.find((p: Plan) => p.id === parseInt(params.planId as string));
          console.log('Plan found from API:', planData);
        }
        
        // Fallback to localStorage if no URL param or plan not found
        if (!planData) {
          const selectedPlan = localStorage.getItem('selectedPlan');
          console.log('Selected plan from localStorage:', selectedPlan);
          
          if (selectedPlan) {
            planData = JSON.parse(selectedPlan);
            console.log('Parsed plan data from localStorage:', planData);
          }
        }
        
        if (!planData) {
          console.log('No plan found, redirecting to subscription');
          setLocation('/subscription');
          return;
        }

        setPlan(planData);

        // Check for proration data in localStorage
        const prorationData = localStorage.getItem('prorationData');
        if (prorationData) {
          const parsedProration = JSON.parse(prorationData);
          setProration(parsedProration);
          console.log('Proration data found:', parsedProration);
        }

        // Create setup intent for payment method
        console.log('Creating setup intent...');
        const data = await apiRequest('/api/stripe/setup-intent', {
          method: 'POST'
        });

        console.log('Setup intent response data:', data);
        
        if (data && data.clientSecret) {
          console.log('Setup intent created successfully with client secret');
          setClientSecret(data.clientSecret);
        } else {
          console.error('No client secret in response:', data);
          throw new Error('No client secret received');
        }
      } catch (error: any) {
        console.error('Error setting up checkout:', error);
        toast({
          title: "Setup Error",
          description: "Failed to setup checkout. Please try again.",
          variant: "destructive",
        });
        setLocation('/subscription');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPlanAndCreateIntent();
  }, [location, params, setLocation, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Setting up checkout...</p>
        </div>
      </div>
    );
  }

  if (!clientSecret || !plan) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400">Failed to load checkout. Please try again.</p>
          <Button onClick={() => setLocation('/subscription')} className="mt-4">
            Back to Subscription
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Complete Your Subscription
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              You're just one step away from unlocking premium features
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  Order Summary
                </CardTitle>
                <CardDescription>
                  Review your subscription details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{plan.displayName}</h3>
                      <Badge variant="secondary" className="mt-1">
                        {plan.name === 'starter' ? 'Most Popular' : 'Premium'}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold">${(plan.price / 100).toFixed(2)}</p>
                      <p className="text-sm text-gray-500">per month</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Monthly Tokens:</span>
                      <span className="font-medium">
                        {plan.monthlyTokens.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Transcription Hours:</span>
                      <span className="font-medium">{plan.transcriptionHours} hours</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Included Features:</h4>
                  <div className="grid grid-cols-1 gap-2">
                    {plan.features.map((feature) => (
                      <div key={feature} className="flex items-center gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                        <span className="capitalize">
                          {feature.replace(/_/g, ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4">
                  {proration ? (
                    <>
                      <div className="space-y-2 mb-3">
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>Plan Upgrade</span>
                          <span>{proration.fromPlan} → {proration.toPlan}</span>
                        </div>
                        <div className="flex justify-between text-sm text-gray-500">
                          <span>Monthly Rate</span>
                          <span>${(plan.price / 100).toFixed(2)}</span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center font-semibold">
                        <span>Prorated Amount Due Today</span>
                        <span className="text-xl text-green-600">${Math.abs(proration.prorationAmount).toFixed(2)}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {proration.description}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between items-center font-semibold">
                        <span>Total (Monthly)</span>
                        <span className="text-xl">${(plan.price / 100).toFixed(2)}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Billed monthly • Cancel anytime
                      </p>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Payment Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Payment Details
                </CardTitle>
                <CardDescription>
                  Enter your payment information to complete the subscription
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Elements 
                  stripe={stripePromise} 
                  options={{ 
                    clientSecret,
                    appearance: {
                      theme: 'stripe',
                      variables: {
                        colorPrimary: '#3b82f6',
                      }
                    }
                  }}
                >
                  <CheckoutForm plan={plan} proration={proration} />
                </Elements>
              </CardContent>
            </Card>
          </div>

          {/* Security Notice */}
          <div className="mt-8 text-center">
            <div className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800 px-4 py-2 rounded-full shadow-sm">
              <Shield className="h-4 w-4" />
              <span>Secured by Stripe • 256-bit SSL encryption</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}