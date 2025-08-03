import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, AlertTriangle, RefreshCw } from "lucide-react";
import { format, differenceInDays, differenceInHours } from "date-fns";

interface CancellationStatusProps {
  subscription: {
    status: string;
    currentPeriodEnd: string;
    gracePeriodEnd: string | null;
    cancellationDate: string | null;
    usageSnapshotAtCancellation?: any;
  };
  onReactivate?: () => void;
  isReactivating?: boolean;
}

export function CancellationStatus({ subscription, onReactivate, isReactivating = false }: CancellationStatusProps) {
  if (subscription.status !== 'pending_cancellation') {
    return null;
  }

  const now = new Date();
  const currentPeriodEnd = new Date(subscription.currentPeriodEnd);
  const gracePeriodEnd = subscription.gracePeriodEnd ? new Date(subscription.gracePeriodEnd) : null;
  const cancellationDate = subscription.cancellationDate ? new Date(subscription.cancellationDate) : null;

  const isInBillingPeriod = now <= currentPeriodEnd;
  const isInGracePeriod = gracePeriodEnd && now > currentPeriodEnd && now <= gracePeriodEnd;
  const daysUntilPeriodEnd = Math.max(0, differenceInDays(currentPeriodEnd, now));
  const hoursUntilPeriodEnd = Math.max(0, differenceInHours(currentPeriodEnd, now));
  const daysInGracePeriod = gracePeriodEnd ? Math.max(0, differenceInDays(gracePeriodEnd, now)) : 0;

  return (
    <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950 dark:border-orange-800">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-orange-800 dark:text-orange-200">
            <AlertTriangle className="h-5 w-5" />
            Subscription Cancelled
          </CardTitle>
          <Badge variant="secondary" className="bg-orange-200 text-orange-800 dark:bg-orange-800 dark:text-orange-200">
            {isInBillingPeriod ? "Premium Access Active" : isInGracePeriod ? "Grace Period" : "Expired"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isInBillingPeriod && (
          <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950">
            <Clock className="h-4 w-4" />
            <AlertDescription className="text-blue-800 dark:text-blue-200">
              <strong>You still have full premium access!</strong> All features remain available until your billing period ends.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Access Timeline</span>
            <span className="text-muted-foreground">
              Cancelled on {cancellationDate ? format(cancellationDate, "MMM d, yyyy") : "Unknown"}
            </span>
          </div>

          {isInBillingPeriod && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Premium access ends:</span>
                <span className="font-medium">{format(currentPeriodEnd, "MMM d, yyyy 'at' h:mm a")}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>
                  {daysUntilPeriodEnd > 0 
                    ? `${daysUntilPeriodEnd} days remaining` 
                    : `${hoursUntilPeriodEnd} hours remaining`
                  }
                </span>
              </div>
            </div>
          )}

          {gracePeriodEnd && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Grace period ends:</span>
                <span className="font-medium">{format(gracePeriodEnd, "MMM d, yyyy 'at' h:mm a")}</span>
              </div>
              {isInGracePeriod && (
                <div className="flex items-center gap-2 text-sm text-orange-600 dark:text-orange-400">
                  <RefreshCw className="h-4 w-4" />
                  <span>{daysInGracePeriod} days left to reactivate</span>
                </div>
              )}
            </div>
          )}
        </div>

        {subscription.usageSnapshotAtCancellation && (
          <Alert className="border-green-200 bg-green-50 dark:bg-green-950">
            <AlertDescription className="text-green-800 dark:text-green-200">
              <strong>Your usage is saved!</strong> If you reactivate, you'll get back your original limits:
              <div className="mt-2 text-sm">
                • {subscription.usageSnapshotAtCancellation.tokenLimit?.toLocaleString() || 'N/A'} AI tokens per month
                • {subscription.usageSnapshotAtCancellation.transcriptionLimit || 'N/A'} transcription hours per month
              </div>
            </AlertDescription>
          </Alert>
        )}

        {(isInBillingPeriod || isInGracePeriod) && onReactivate && (
          <div className="flex flex-col gap-3">
            <Button 
              onClick={onReactivate}
              disabled={isReactivating}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              {isReactivating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Reactivating...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reactivate Subscription
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              {isInBillingPeriod 
                ? "Reactivate now to continue uninterrupted service"
                : "Reactivate during grace period to restore full access"
              }
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}