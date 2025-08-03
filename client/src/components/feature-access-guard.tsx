import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AlertCircle, Lock, Zap, TrendingUp, Crown, ArrowRight } from 'lucide-react';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';

interface FeatureAccessInfo {
  canAccessFeature: boolean;
  reason?: string;
  upgradeRequired?: boolean;
  currentPlan?: string;
  requiredPlan?: string;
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

interface FeatureAccessGuardProps {
  feature: string;
  children: React.ReactNode;
  showUpgrade?: boolean;
  fallbackContent?: React.ReactNode;
}

const planIcons = {
  free: <Lock className="w-4 h-4" />,
  starter: <Zap className="w-4 h-4" />,
  premium: <TrendingUp className="w-4 h-4" />,
  enterprise: <Crown className="w-4 h-4" />
};

const planColors = {
  free: 'bg-gray-100 text-gray-800',
  starter: 'bg-blue-100 text-blue-800',
  premium: 'bg-purple-100 text-purple-800',
  enterprise: 'bg-yellow-100 text-yellow-800'
};

export default function FeatureAccessGuard({ feature, children, showUpgrade = true, fallbackContent }: FeatureAccessGuardProps) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isChecking, setIsChecking] = useState(true);

  // Check feature access
  const { data: accessInfo, isLoading: accessLoading } = useQuery<FeatureAccessInfo>({
    queryKey: ['/api/feature-access', feature],
    enabled: false, // We'll trigger this manually
  });

  // Get usage status
  const { data: usageStatus } = useQuery<UsageStatus>({
    queryKey: ['/api/subscription/usage'],
  });

  // Check access on mount
  const [hasAccess, setHasAccess] = useState(false);
  
  useEffect(() => {
    const checkAccess = async () => {
      try {
        setIsChecking(true);
        const response = await fetch(`/api/feature-access/${feature}`);
        const data = await response.json();
        
        if (response.ok && data.canAccessFeature) {
          // Feature is accessible
          setHasAccess(true);
        } else {
          // Feature is not accessible
          setHasAccess(false);
        }
        setIsChecking(false);
      } catch (error) {
        console.error('Error checking feature access:', error);
        setHasAccess(false);
        setIsChecking(false);
      }
    };

    checkAccess();
  }, [feature]);

  const handleUpgrade = () => {
    navigate('/subscription');
  };

  // Show loading state
  if (isChecking || accessLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // If access is granted, show the feature
  if (hasAccess) {
    return <>{children}</>;
  }

  // If access is denied, show upgrade prompt or fallback
  if (fallbackContent) {
    return <>{fallbackContent}</>;
  }

  return (
    <div className="space-y-6">
      {/* Feature Access Alert */}
      <Alert className="border-orange-200 bg-orange-50">
        <Lock className="h-4 w-4 text-orange-600" />
        <AlertDescription className="text-orange-800">
          <div className="flex items-center justify-between">
            <span>{accessInfo?.reason || 'This feature requires a subscription upgrade'}</span>
            <Badge variant="outline" className={`ml-2 ${planColors[accessInfo?.currentPlan as keyof typeof planColors] || 'bg-gray-100'}`}>
              {planIcons[accessInfo?.currentPlan as keyof typeof planIcons]}
              <span className="ml-1 capitalize">{accessInfo?.currentPlan || 'Free'}</span>
            </Badge>
          </div>
        </AlertDescription>
      </Alert>

      {/* Usage Status (if available) */}
      {usageStatus && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Current Usage
            </CardTitle>
            <CardDescription>
              Your current subscription usage and limits
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Token Usage */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">AI Tokens</span>
                <span className="text-sm text-gray-600">
                  {usageStatus.currentTokens.toLocaleString()} / {usageStatus.tokenLimit === -1 ? 'Unlimited' : usageStatus.tokenLimit.toLocaleString()}
                </span>
              </div>
              <Progress value={usageStatus.tokenUsagePercent} className="h-2" />
            </div>

            {/* Transcription Usage */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Transcription Minutes</span>
                <span className="text-sm text-gray-600">
                  {usageStatus.currentMinutes} / {usageStatus.transcriptionLimit === -1 ? 'Unlimited' : usageStatus.transcriptionLimit} minutes
                </span>
              </div>
              <Progress value={usageStatus.transcriptionUsagePercent} className="h-2" />
            </div>

            {/* Overage Warning */}
            {usageStatus.estimatedOverage > 0 && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Estimated overage charges: ${(usageStatus.estimatedOverage / 100).toFixed(2)}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Upgrade Prompt */}
      {showUpgrade && accessInfo?.upgradeRequired && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-yellow-600" />
              Upgrade Required
            </CardTitle>
            <CardDescription>
              Get access to {feature.replace('_', ' ')} and more premium features
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600">
              <p>This feature requires a <strong className="capitalize">{accessInfo.requiredPlan}</strong> subscription or higher.</p>
              <p className="mt-2">Current plan: <strong className="capitalize">{accessInfo.currentPlan}</strong></p>
            </div>

            <div className="flex gap-3">
              <Button onClick={handleUpgrade} className="flex-1">
                <Crown className="w-4 h-4 mr-2" />
                Upgrade Now
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button variant="outline" onClick={() => navigate('/subscription')}>
                View Plans
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Hook for programmatic feature access checking
export function useFeatureAccess(feature: string) {
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [accessInfo, setAccessInfo] = useState<FeatureAccessInfo | null>(null);

  useEffect(() => {
    const checkAccess = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(`/api/feature-access/${feature}`);
        const data = await response.json();
        
        if (response.ok) {
          setHasAccess(true);
          setAccessInfo(data);
        } else {
          setHasAccess(false);
          setAccessInfo(data);
        }
      } catch (error) {
        console.error('Error checking feature access:', error);
        setHasAccess(false);
        setAccessInfo(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAccess();
  }, [feature]);

  return { hasAccess, isLoading, accessInfo };
}