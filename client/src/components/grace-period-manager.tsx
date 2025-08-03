import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Clock, CheckCircle, XCircle, AlertTriangle, RotateCcw, Calendar } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface GracePeriodEligibility {
  eligible: boolean;
  gracePeriodEnd: Date | null;
  originalSubscriptionId: number | null;
  usageSnapshot: any;
}

interface ReactivationHistoryItem {
  originalCancellation: Date;
  reactivationDate: Date;
  gracePeriodUsed: boolean;
  planName: string;
}

interface GracePeriodManagerProps {
  currentSubscription: any;
  onReactivationSuccess?: () => void;
  onCancellationSuccess?: () => void;
}

export function GracePeriodManager({ 
  currentSubscription, 
  onReactivationSuccess, 
  onCancellationSuccess 
}: GracePeriodManagerProps) {
  const [selectedGraceDays, setSelectedGraceDays] = useState(7);
  const [showCancellationConfirm, setShowCancellationConfirm] = useState(false);
  const queryClient = useQueryClient();

  // Check grace period eligibility
  const { data: eligibility, isLoading: checkingEligibility } = useQuery<GracePeriodEligibility>({
    queryKey: ['/api/subscription/grace-period-eligibility', currentSubscription?.planId],
    enabled: !!currentSubscription?.planId,
  });

  // Get reactivation history
  const { data: historyData } = useQuery<{ history: ReactivationHistoryItem[] }>({
    queryKey: ['/api/subscription/reactivation-history'],
  });

  // Cancel subscription with grace period
  const cancelWithGracePeriod = useMutation({
    mutationFn: async (graceDays: number) => 
      apiRequest('/api/subscription/cancel-with-grace-period', {
        method: 'POST',
        body: JSON.stringify({ graceDays }),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/subscription/current'] });
      queryClient.invalidateQueries({ queryKey: ['/api/subscription/grace-period-eligibility'] });
      queryClient.invalidateQueries({ queryKey: ['/api/subscription/reactivation-history'] });
      setShowCancellationConfirm(false);
      onCancellationSuccess?.();
    }
  });

  // Reactivate subscription
  const reactivateSubscription = useMutation({
    mutationFn: async () => 
      apiRequest('/api/subscription/reactivate-in-grace-period', {
        method: 'POST',
        body: JSON.stringify({ originalPlanId: currentSubscription?.planId }),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/subscription/current'] });
      queryClient.invalidateQueries({ queryKey: ['/api/subscription/grace-period-eligibility'] });
      queryClient.invalidateQueries({ queryKey: ['/api/subscription/reactivation-history'] });
      onReactivationSuccess?.();
    }
  });

  // Calculate time remaining in grace period
  const getTimeRemaining = (gracePeriodEnd: Date) => {
    const now = new Date();
    const endDate = new Date(gracePeriodEnd);
    const timeLeft = endDate.getTime() - now.getTime();
    
    if (timeLeft <= 0) return { expired: true, days: 0, hours: 0, minutes: 0 };
    
    const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
    
    return { expired: false, days, hours, minutes };
  };

  // Calculate progress percentage
  const getGracePeriodProgress = (gracePeriodEnd: Date, usageSnapshot: any) => {
    if (!usageSnapshot?.snapshotDate) return 0;
    
    const start = new Date(usageSnapshot.snapshotDate);
    const end = new Date(gracePeriodEnd);
    const now = new Date();
    
    const totalDuration = end.getTime() - start.getTime();
    const elapsed = now.getTime() - start.getTime();
    
    return Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
  };

  const isPendingCancellation = currentSubscription?.status === 'pending_cancellation';
  const isEligibleForReactivation = eligibility?.eligible && !checkingEligibility;
  
  let timeRemaining: any = null;
  let progressPercentage = 0;
  
  if (eligibility?.gracePeriodEnd) {
    timeRemaining = getTimeRemaining(eligibility.gracePeriodEnd);
    progressPercentage = getGracePeriodProgress(eligibility.gracePeriodEnd, eligibility.usageSnapshot);
  }

  return (
    <div className="space-y-6">
      {/* Grace Period Status Card */}
      {isPendingCancellation && isEligibleForReactivation && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <CardTitle className="text-orange-800">Subscription in Grace Period</CardTitle>
            </div>
            <CardDescription className="text-orange-700">
              Your subscription is cancelled but you can reactivate it without losing your usage or billing cycle.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {timeRemaining && !timeRemaining.expired && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-orange-700">Grace period expires in:</span>
                  <span className="font-medium text-orange-800">
                    {timeRemaining.days}d {timeRemaining.hours}h {timeRemaining.minutes}m
                  </span>
                </div>
                <Progress value={progressPercentage} className="h-2" />
              </div>
            )}
            
            {eligibility?.usageSnapshot && (
              <div className="bg-white rounded-md p-3 border border-orange-200">
                <h4 className="font-medium text-orange-800 mb-2">Usage at Cancellation</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-600">Tokens Used:</span>
                    <span className="ml-2 font-medium">{eligibility.usageSnapshot.tokensUsed?.toLocaleString() || 0}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Minutes Used:</span>
                    <span className="ml-2 font-medium">{eligibility.usageSnapshot.transcriptionMinutes || 0}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex space-x-3">
              <Button 
                onClick={() => reactivateSubscription.mutate()}
                disabled={reactivateSubscription.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                {reactivateSubscription.isPending ? 'Reactivating...' : 'Reactivate Subscription'}
              </Button>
              <Button variant="outline" className="text-orange-700 border-orange-300">
                <Calendar className="h-4 w-4 mr-2" />
                Expires {eligibility?.gracePeriodEnd ? new Date(eligibility.gracePeriodEnd).toLocaleDateString() : 'Unknown'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Grace Period Cancellation Card */}
      {!isPendingCancellation && currentSubscription?.status === 'active' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5" />
              <span>Grace Period Cancellation</span>
            </CardTitle>
            <CardDescription>
              Cancel your subscription with a grace period, allowing you to reactivate without losing your usage or billing cycle.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Grace Period Length</label>
              <select 
                value={selectedGraceDays}
                onChange={(e) => setSelectedGraceDays(Number(e.target.value))}
                className="w-full p-2 border rounded-md"
              >
                <option value={3}>3 Days</option>
                <option value={7}>7 Days (Recommended)</option>
                <option value={14}>14 Days</option>
                <option value={30}>30 Days</option>
              </select>
              <p className="text-sm text-gray-600">
                During the grace period, you can reactivate your subscription and restore your exact usage and billing cycle.
              </p>
            </div>

            {!showCancellationConfirm ? (
              <Button 
                variant="outline" 
                className="text-red-600 border-red-300 hover:bg-red-50"
                onClick={() => setShowCancellationConfirm(true)}
              >
                Cancel with Grace Period
              </Button>
            ) : (
              <div className="space-y-3 p-4 bg-red-50 rounded-md border border-red-200">
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Are you sure you want to cancel your subscription with a {selectedGraceDays}-day grace period?
                    Your subscription will be cancelled but you can reactivate it until {new Date(Date.now() + selectedGraceDays * 24 * 60 * 60 * 1000).toLocaleDateString()}.
                  </AlertDescription>
                </Alert>
                <div className="flex space-x-3">
                  <Button 
                    variant="destructive"
                    onClick={() => cancelWithGracePeriod.mutate(selectedGraceDays)}
                    disabled={cancelWithGracePeriod.isPending}
                  >
                    {cancelWithGracePeriod.isPending ? 'Cancelling...' : 'Confirm Cancellation'}
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => setShowCancellationConfirm(false)}
                  >
                    Keep Subscription
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Reactivation History */}
      {historyData?.history && historyData.history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <RotateCcw className="h-5 w-5" />
              <span>Reactivation History</span>
            </CardTitle>
            <CardDescription>
              Your previous subscription cancellations and reactivations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {historyData.history.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                  <div>
                    <div className="font-medium">{item.planName}</div>
                    <div className="text-sm text-gray-600">
                      Cancelled: {new Date(item.originalCancellation).toLocaleDateString()}
                    </div>
                    <div className="text-sm text-gray-600">
                      Reactivated: {new Date(item.reactivationDate).toLocaleDateString()}
                    </div>
                  </div>
                  <Badge variant={item.gracePeriodUsed ? "default" : "secondary"}>
                    {item.gracePeriodUsed ? 'Grace Period Used' : 'Immediate Reactivation'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error Messages */}
      {cancelWithGracePeriod.error && (
        <Alert className="border-red-200 bg-red-50">
          <XCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {(cancelWithGracePeriod.error as any)?.message || 'Failed to cancel subscription'}
          </AlertDescription>
        </Alert>
      )}

      {reactivateSubscription.error && (
        <Alert className="border-red-200 bg-red-50">
          <XCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {(reactivateSubscription.error as any)?.message || 'Failed to reactivate subscription'}
          </AlertDescription>
        </Alert>
      )}

      {/* Success Messages */}
      {cancelWithGracePeriod.isSuccess && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Subscription cancelled with grace period. You can reactivate it anytime before the grace period expires.
          </AlertDescription>
        </Alert>
      )}

      {reactivateSubscription.isSuccess && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Subscription reactivated successfully! Your usage and billing cycle have been restored.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}