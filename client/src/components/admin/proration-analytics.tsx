import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3,
  DollarSign,
  Users,
  RefreshCw,
  ArrowUpDown,
  PieChart
} from 'lucide-react';

interface ProrationAnalytics {
  totalCalculations: number;
  totalProrationAmount: number;
  upgradeCount: number;
  downgradeCount: number;
  lateralCount: number;
  averageProrationAmount: number;
  monthlyTrends: {
    month: string;
    upgrades: number;
    downgrades: number;
    totalAmount: number;
  }[];
  topChanges: {
    fromPlan: string;
    toPlan: string;
    count: number;
    totalAmount: number;
  }[];
  refundAnalytics: {
    totalRefunds: number;
    totalRefundAmount: number;
    refundsByType: {
      full: number;
      partial: number;
      prorated: number;
      custom: number;
    };
  };
  changeRequestAnalytics: {
    pendingRequests: number;
    approvedRequests: number;
    completedRequests: number;
    averageProcessingTime: number;
  };
}

export default function ProrationAnalytics() {
  const { toast } = useToast();
  const [analytics, setAnalytics] = useState<ProrationAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const response = await apiRequest('/api/admin/analytics/proration', {
        method: 'GET'
      });
      
      setAnalytics(response);
    } catch (error) {
      console.error('Error loading proration analytics:', error);
      toast({
        title: "Error",
        description: "Failed to load proration analytics",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="text-center py-12">
        <BarChart3 className="h-16 w-16 mx-auto text-gray-400 mb-4" />
        <p className="text-gray-600">No analytics data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Calculations</p>
                <p className="text-2xl font-bold">{analytics.totalCalculations.toLocaleString()}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Proration</p>
                <p className={`text-2xl font-bold ${analytics.totalProrationAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ${Math.abs(analytics.totalProrationAmount).toFixed(2)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg. Proration</p>
                <p className="text-2xl font-bold">${analytics.averageProrationAmount.toFixed(2)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Refunds</p>
                <p className="text-2xl font-bold text-red-600">
                  ${analytics.refundAnalytics.totalRefundAmount.toFixed(2)}
                </p>
              </div>
              <RefreshCw className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Change Type Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <ArrowUpDown className="h-5 w-5 mr-2" />
              Change Type Distribution
            </CardTitle>
            <CardDescription>
              Breakdown of subscription change types
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <span className="font-medium">Upgrades</span>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary">{analytics.upgradeCount}</Badge>
                <span className="text-sm text-muted-foreground">
                  {analytics.totalCalculations > 0 
                    ? ((analytics.upgradeCount / analytics.totalCalculations) * 100).toFixed(1)
                    : 0}%
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center space-x-2">
                <TrendingDown className="h-4 w-4 text-red-600" />
                <span className="font-medium">Downgrades</span>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary">{analytics.downgradeCount}</Badge>
                <span className="text-sm text-muted-foreground">
                  {analytics.totalCalculations > 0 
                    ? ((analytics.downgradeCount / analytics.totalCalculations) * 100).toFixed(1)
                    : 0}%
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center space-x-2">
                <ArrowUpDown className="h-4 w-4 text-blue-600 rotate-90" />
                <span className="font-medium">Lateral Moves</span>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary">{analytics.lateralCount}</Badge>
                <span className="text-sm text-muted-foreground">
                  {analytics.totalCalculations > 0 
                    ? ((analytics.lateralCount / analytics.totalCalculations) * 100).toFixed(1)
                    : 0}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Refund Analytics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <RefreshCw className="h-5 w-5 mr-2" />
              Refund Analytics
            </CardTitle>
            <CardDescription>
              Breakdown of refund calculations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center mb-4">
              <p className="text-2xl font-bold text-red-600">
                {analytics.refundAnalytics.totalRefunds} Refunds
              </p>
              <p className="text-sm text-muted-foreground">
                Total Amount: ${analytics.refundAnalytics.totalRefundAmount.toFixed(2)}
              </p>
            </div>

            <div className="space-y-2">
              {Object.entries(analytics.refundAnalytics.refundsByType).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between p-2 border rounded">
                  <span className="capitalize font-medium">{type} Refunds</span>
                  <Badge variant="outline">{count}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Change Request Analytics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Change Request Status
          </CardTitle>
          <CardDescription>
            Current status of subscription change requests
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <p className="text-2xl font-bold text-orange-600">
                {analytics.changeRequestAnalytics.pendingRequests}
              </p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <p className="text-2xl font-bold text-blue-600">
                {analytics.changeRequestAnalytics.approvedRequests}
              </p>
              <p className="text-sm text-muted-foreground">Approved</p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <p className="text-2xl font-bold text-green-600">
                {analytics.changeRequestAnalytics.completedRequests}
              </p>
              <p className="text-sm text-muted-foreground">Completed</p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <p className="text-2xl font-bold text-purple-600">
                {analytics.changeRequestAnalytics.averageProcessingTime.toFixed(1)}h
              </p>
              <p className="text-sm text-muted-foreground">Avg. Processing</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top Plan Changes */}
      {analytics.topChanges.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <PieChart className="h-5 w-5 mr-2" />
              Popular Plan Changes
            </CardTitle>
            <CardDescription>
              Most common subscription plan transitions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.topChanges.map((change, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">
                      {change.fromPlan} → {change.toPlan}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {change.count} changes
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${change.totalAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ${Math.abs(change.totalAmount).toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Total Impact
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Monthly Trends */}
      {analytics.monthlyTrends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="h-5 w-5 mr-2" />
              Monthly Trends
            </CardTitle>
            <CardDescription>
              Proration activity over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.monthlyTrends.map((trend, idx) => (
                <div key={idx} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium">{trend.month}</h3>
                    <p className={`font-bold ${trend.totalAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ${Math.abs(trend.totalAmount).toFixed(2)}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center space-x-1">
                      <TrendingUp className="h-3 w-3 text-green-600" />
                      <span>Upgrades: {trend.upgrades}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <TrendingDown className="h-3 w-3 text-red-600" />
                      <span>Downgrades: {trend.downgrades}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}