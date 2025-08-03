import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import EmailVerificationCard from "@/components/email-verification-card";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  User, 
  Mail, 
  Calendar, 
  FileText, 
  Clock,
  ArrowLeft,
  Edit,
  Save,
  X,
  Crown,
  Star,
  Zap,
  Building,
  TrendingUp,
  CreditCard,
  Users,
  Phone
} from "lucide-react";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { AiUsageDisplay } from "@/components/AiUsageDisplay";



interface UserSubscription {
  id: number;
  userId: number;
  planId: number;
  stripeSubscriptionId: string | null;
  status: 'active' | 'cancelled' | 'past_due';
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancellationDate: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SubscriptionResponse {
  subscription: UserSubscription;
  plan: {
    id: number;
    name: string;
    displayName: string;
    price: number;
    monthlyTokens: number;
    transcriptionHours: number;
    features: string[];
  };
}

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(user?.name || "");



  // Fetch current subscription
  const { data: currentSubscription } = useQuery<SubscriptionResponse>({
    queryKey: ['/api/subscription/current'],
    enabled: !!user,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      return await apiRequest("/api/profile", {
        method: "PUT",
        body: JSON.stringify(data)
      });
    },
    onSuccess: () => {
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      });
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleSave = () => {
    if (editedName.trim() && editedName !== user?.name) {
      updateProfileMutation.mutate({ name: editedName.trim() });
    } else {
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setEditedName(user?.name || "");
    setIsEditing(false);
  };

  const getSubscriptionBadgeColor = (tier: string) => {
    switch (tier) {
      case 'premium':
        return 'bg-gradient-to-r from-purple-500 to-pink-500 text-white';
      case 'starter':
        return 'bg-gradient-to-r from-blue-500 to-blue-600 text-white';
      case 'enterprise':
        return 'bg-gradient-to-r from-blue-600 to-blue-800 text-white';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatSubscriptionTier = (tier: string) => {
    return tier.charAt(0).toUpperCase() + tier.slice(1);
  };

  const getPlanIcon = (planName: string) => {
    switch (planName?.toLowerCase()) {
      case 'free': return Star;
      case 'starter': return Zap;
      case 'premium': return Crown;
      case 'enterprise': return Building;
      default: return Star;
    }
  };

  const getPlanPrice = (planName: string) => {
    switch (planName?.toLowerCase()) {
      case 'free': return 'Free';
      case 'starter': return '$9.99/month';
      case 'premium': return '$24.99/month';
      case 'enterprise': return 'Custom';
      default: return 'Free';
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const formatMinutes = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-6">Please sign in to view your profile.</p>
          <Link href="/">
            <Button>Go to Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
              <p className="text-gray-600">Manage your account settings and preferences</p>
            </div>
          </div>
        </div>

        {/* Email Verification Card */}
        {!user.isEmailVerified && (
          <div className="mb-6">
            <EmailVerificationCard />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Information */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center space-x-2">
                      <User className="w-5 h-5" />
                      <span>Profile Information</span>
                    </CardTitle>
                    <CardDescription>
                      Update your personal information and preferences
                    </CardDescription>
                  </div>
                  {!isEditing && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditing(true)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Full Name</Label>
                    {isEditing ? (
                      <div className="flex space-x-2 mt-1">
                        <Input
                          id="name"
                          value={editedName}
                          onChange={(e) => setEditedName(e.target.value)}
                          placeholder="Enter your full name"
                        />
                        <Button
                          size="sm"
                          onClick={handleSave}
                          disabled={updateProfileMutation.isPending}
                        >
                          <Save className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCancel}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-1 p-3 bg-gray-50 rounded-md">
                        {user.name}
                      </div>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <div className="mt-1 p-3 bg-gray-50 rounded-md flex items-center space-x-2">
                      <Mail className="w-4 h-4 text-gray-500" />
                      <span>{user.email}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Email address cannot be changed. Contact support if needed.
                    </p>
                  </div>

                  {user.phone && (
                    <div>
                      <Label>Phone Number</Label>
                      <div className="mt-1 p-3 bg-gray-50 rounded-md flex items-center space-x-2">
                        <Phone className="w-4 h-4 text-gray-500" />
                        <span>{user.phone}</span>
                      </div>
                    </div>
                  )}

                  <div>
                    <Label>Member Since</Label>
                    <div className="mt-1 p-3 bg-gray-50 rounded-md flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-gray-500" />
                      <span>{new Date(user.createdAt).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}</span>
                    </div>
                  </div>

                  <div>
                    <Label>Authentication Method</Label>
                    <div className="mt-1 p-3 bg-gray-50 rounded-md flex items-center space-x-2">
                      <Users className="w-4 h-4 text-gray-500" />
                      <span>{user.googleId ? 'Google Sign-In' : 'Email & Password'}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Subscription & Usage */}
          <div className="space-y-6">
            {/* Subscription Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <CreditCard className="w-5 h-5" />
                  <span>Subscription</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {currentSubscription && currentSubscription.subscription && currentSubscription.plan ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Current Plan</span>
                        <Badge className={getSubscriptionBadgeColor(currentSubscription.plan.name)}>
                          {currentSubscription.plan.displayName}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Price</span>
                        <span className="font-semibold">
                          {currentSubscription.plan.price === 0 
                            ? 'Free' 
                            : `$${(currentSubscription.plan.price / 100).toFixed(2)}/month`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Status</span>
                        <Badge variant={currentSubscription.subscription.status === 'active' ? 'default' : 'destructive'}>
                          {currentSubscription.subscription.status}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Billing Period</span>
                        <span className="text-sm text-gray-900">
                          {new Date(currentSubscription.subscription.currentPeriodStart).toLocaleDateString()} - 
                          {new Date(currentSubscription.subscription.currentPeriodEnd).toLocaleDateString()}
                        </span>
                      </div>

                      {currentSubscription.subscription.cancellationDate && (
                        <div className="p-3 bg-orange-50 border border-orange-200 rounded-md">
                          <p className="text-sm text-orange-800">
                            Subscription will end on {new Date(currentSubscription.subscription.currentPeriodEnd).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Current Plan</span>
                        <Badge className={getSubscriptionBadgeColor(user.subscriptionTier)}>
                          {formatSubscriptionTier(user.subscriptionTier)}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Price</span>
                        <span className="font-semibold">{getPlanPrice(user.subscriptionTier)}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Status</span>
                        <Badge variant="default">Active</Badge>
                      </div>

                      {user.subscriptionTier === 'free' && (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                          <p className="text-sm text-blue-800">
                            You're on the free plan with unlimited speech-to-text access. Upgrade to unlock file transcription, audio recordings, and AI features.
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  <Link href="/subscription">
                    <Button className="w-full mt-4">
                      Manage Subscription
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* AI Usage Display - Comprehensive Analytics with All Features */}
            <AiUsageDisplay showTitle={true} compact={false} />

            
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}