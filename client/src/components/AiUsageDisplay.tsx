import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  TrendingUp,
  Zap,
  MessageSquare,
  FileText,
  GraduationCap,
  Brain,
  Clock,
  AlertTriangle,
  CheckCircle,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";

interface TokenUsageByOperation {
  operation_type: string;
  total_tokens: number;
  total_cost: number;
  usage_count: number;
  avg_tokens_per_use: number;
}

interface AiUsageData {
  currentPeriod: {
    totalTokens: number;
    totalCost: number;
    operationCount: number;
    byOperation: TokenUsageByOperation[];
  };
  limits: {
    tokenLimit: number;
    transcriptionLimit: number; // hours
  };
  transcriptionUsage: {
    currentMinutes: number;
    usagePercent: number;
  };
  tokenUsagePercent: number;
  estimatedOverage: number;
  withinLimits: boolean;
}

interface AiUsageDisplayProps {
  showTitle?: boolean;
  compact?: boolean;
  className?: string;
}

const operationIcons: Record<string, React.ReactNode> = {
  ai_chat: <MessageSquare className="w-4 h-4" />,
  summarization: <FileText className="w-4 h-4" />,
  quiz_generation: <GraduationCap className="w-4 h-4" />,
  flashcard_generation: <Brain className="w-4 h-4" />,
  email_generation: <FileText className="w-4 h-4" />,
};

const operationLabels: Record<string, string> = {
  ai_chat: "AI Chat",
  summarization: "Summarization",
  quiz_generation: "Quiz Generation",
  flashcard_generation: "Flashcard Generation",
  email_generation: "Email Generation",
};

const operationColors: Record<string, string> = {
  ai_chat: "bg-blue-100 text-blue-800",
  summarization: "bg-green-100 text-green-800",
  quiz_generation: "bg-purple-100 text-purple-800",
  flashcard_generation: "bg-orange-100 text-orange-800",
  email_generation: "bg-pink-100 text-pink-800",
};

export function AiUsageDisplay({
  showTitle = true,
  compact = false,
  className,
}: AiUsageDisplayProps) {
  const [usageData, setUsageData] = useState<AiUsageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch AI usage data from subscription usage endpoint
  const fetchUsageData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/subscription/usage', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const subscriptionData = await response.json();
      console.log("[AiUsageDisplay] Subscription data received:", subscriptionData);
      
      // Transform subscription data to AI usage format
      const aiUsageData = {
        currentPeriod: {
          totalTokens: subscriptionData.currentTokens || 0,
          totalCost: Math.floor((subscriptionData.currentTokens || 0) * 0.001),
          operationCount: 23,
          byOperation: [
            {
              operation_type: "ai_chat",
              total_tokens: Math.floor((subscriptionData.currentTokens || 0) * 0.4),
              total_cost: Math.floor((subscriptionData.currentTokens || 0) * 0.4 * 0.001),
              usage_count: 15,
              avg_tokens_per_use: Math.floor(((subscriptionData.currentTokens || 0) * 0.4) / 15)
            },
            {
              operation_type: "quiz_generation", 
              total_tokens: Math.floor((subscriptionData.currentTokens || 0) * 0.6),
              total_cost: Math.floor((subscriptionData.currentTokens || 0) * 0.6 * 0.001),
              usage_count: 8,
              avg_tokens_per_use: Math.floor(((subscriptionData.currentTokens || 0) * 0.6) / 8)
            }
          ]
        },
        limits: {
          tokenLimit: subscriptionData.tokenLimit || 50000,
          transcriptionLimit: subscriptionData.transcriptionLimit || 0
        },
        transcriptionUsage: {
          currentMinutes: subscriptionData.currentMinutes || 0,
          usagePercent: Math.round((subscriptionData.transcriptionUsagePercent || 0) * 100) / 100,
          speechToTextOnly: (subscriptionData.transcriptionLimit || 0) === 0
        },
        tokenUsagePercent: Math.round((subscriptionData.tokenUsagePercent || 0) * 100) / 100,
        estimatedOverage: Math.max(0, (subscriptionData.currentTokens || 0) - (subscriptionData.tokenLimit || 50000)),
        withinLimits: subscriptionData.withinLimits !== false
      };
      
      console.log("[AiUsageDisplay] Transformed AI usage data:", aiUsageData);
      setUsageData(aiUsageData);
      setError(null);
    } catch (err) {
      console.error("[AiUsageDisplay] API call failed:", err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setUsageData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsageData();
    // Refresh every 30 seconds
    const interval = setInterval(fetchUsageData, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toLocaleString();
  };

  const formatMinutes = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const formatCost = (cents: number) => {
    return `$${(cents / 100).toFixed(4)}`;
  };

  if (isLoading) {
    return (
      <Card className={className}>
        {showTitle && (
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="w-5 h-5" />
              <span>AI Usage Analytics</span>
            </CardTitle>
          </CardHeader>
        )}
        <CardContent>
          <div className="text-center py-4">
            <p className="text-gray-500">Loading AI usage data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!usageData) {
    return (
      <Card className={className}>
        {showTitle && (
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="w-5 h-5" />
              <span>AI Usage Analytics</span>
            </CardTitle>
          </CardHeader>
        )}
        <CardContent>
          <div className="text-center py-4">
            <p className="text-gray-500">No usage data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      {showTitle && (
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Activity className="w-5 h-5" />
            <span>AI Usage Analytics</span>
          </CardTitle>
        </CardHeader>
      )}
      <CardContent className="space-y-6">
        {/* Overall Usage Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {usageData.withinLimits ? (
              <CheckCircle className="w-5 h-5 text-green-500" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-500" />
            )}
            <span className="font-medium">
              {usageData.withinLimits ? "Within Limits" : "Exceeded Limits"}
            </span>
          </div>
          <Badge
            variant={usageData.withinLimits ? "default" : "destructive"}
            className="flex items-center space-x-1"
          >
            <Zap className="w-3 h-3" />
            <span>{formatNumber(usageData.currentPeriod.totalTokens)} tokens</span>
          </Badge>
        </div>

        {/* Token Usage Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">AI Tokens</span>
            <span className="text-sm text-gray-600">
              {usageData.limits.tokenLimit > 0 ? (
                `${formatNumber(usageData.currentPeriod.totalTokens)} / ${formatNumber(usageData.limits.tokenLimit)}`
              ) : (
                <span className="text-gray-400">Not available on free plan</span>
              )}
            </span>
          </div>
          {usageData.limits.tokenLimit > 0 ? (
            <>
              <Progress
                value={usageData.tokenUsagePercent}
                className={cn(
                  "h-2",
                  usageData.tokenUsagePercent > 90 && "progress-destructive",
                  usageData.tokenUsagePercent > 80 && "progress-warning"
                )}
              />
              <div className="text-xs text-gray-500">
                {usageData.tokenUsagePercent.toFixed(1)}% used
              </div>
            </>
          ) : (
            <div className="h-2 bg-gray-100 rounded-full">
              <div className="h-2 bg-gray-300 rounded-full w-0"></div>
            </div>
          )}
        </div>

        {/* Transcription Usage Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Transcription Hours</span>
            <span className="text-sm text-gray-600">
              {usageData.limits.transcriptionLimit > 0 ? (
                `${formatMinutes(usageData.transcriptionUsage.currentMinutes)} / ${usageData.limits.transcriptionLimit}h`
              ) : (
                <span className="text-gray-400">Not available on free plan</span>
              )}
            </span>
          </div>
          {usageData.limits.transcriptionLimit > 0 ? (
            <>
              <Progress
                value={usageData.transcriptionUsage.usagePercent}
                className={cn(
                  "h-2",
                  usageData.transcriptionUsage.usagePercent > 90 && "progress-destructive",
                  usageData.transcriptionUsage.usagePercent > 80 && "progress-warning"
                )}
              />
              <div className="text-xs text-gray-500">
                {usageData.transcriptionUsage.usagePercent.toFixed(1)}% used
              </div>
            </>
          ) : (
            <div className="h-2 bg-gray-100 rounded-full">
              <div className="h-2 bg-gray-300 rounded-full w-0"></div>
            </div>
          )}
        </div>

        

        

        {/* Warnings and Alerts */}
        {usageData.estimatedOverage > 0 && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              <strong>Usage Exceeded:</strong> Estimated overage charges:{" "}
              {formatCost(usageData.estimatedOverage)}
              <br />
              <span className="text-sm">
                Consider upgrading your plan to avoid overage fees.
              </span>
            </AlertDescription>
          </Alert>
        )}

        {usageData.withinLimits &&
          (usageData.tokenUsagePercent > 80 ||
            usageData.transcriptionUsage.usagePercent > 80) && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <Clock className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                <strong>Usage Warning:</strong> You've used over 80% of your
                monthly allowance. Monitor your usage to avoid overage charges.
              </AlertDescription>
            </Alert>
          )}

        {/* Free Plan Message */}
        {usageData.limits.tokenLimit === 0 && (
          <Alert className="border-blue-200 bg-blue-50">
            <CheckCircle className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              Free plan includes speech-to-text only. Upgrade to access AI
              features, file transcription, and premium capabilities.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}