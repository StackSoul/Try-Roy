import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth-context';
import Header from '@/components/header';
import Footer from '@/components/footer';
import ProrationManager from '@/components/admin/proration-manager';
import RefundManager from '@/components/admin/refund-manager';
import SubscriptionChangeManager from '@/components/admin/subscription-change-manager';
import ProrationAnalytics from '@/components/admin/proration-analytics';
import { 
  Calculator,
  RefreshCw,
  ArrowUpDown,
  BarChart3,
  Settings,
  TrendingUp,
  DollarSign,
  Users,
  Clock
} from 'lucide-react';

interface AdminStats {
  totalUsers: number;
  activeSubscriptions: number;
  monthlyRevenue: number;
  totalProrationAmount: number;
  pendingChangeRequests: number;
  totalRefunds: number;
}

export default function AdminProrationDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'proration' | 'refunds' | 'changes' | 'analytics'>('overview');

  // Check if user has admin access
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const isSuperAdmin = user?.role === 'super_admin';

  useEffect(() => {
    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "You need admin privileges to access this page.",
        variant: "destructive"
      });
      return;
    }

    loadAdminStats();
  }, [isAdmin]);

  const loadAdminStats = async () => {
    try {
      setLoading(true);
      
      // In a real implementation, we would make API calls to get these stats
      // For now, we'll show placeholder data structure
      setStats({
        totalUsers: 0,
        activeSubscriptions: 0,
        monthlyRevenue: 0,
        totalProrationAmount: 0,
        pendingChangeRequests: 0,
        totalRefunds: 0
      });
    } catch (error) {
      console.error('Error loading admin stats:', error);
      toast({
        title: "Error",
        description: "Failed to load admin statistics",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <h1 className="text-2xl font-bold text-red-600 mb-2">Access Denied</h1>
              <p className="text-gray-600">You need admin privileges to access this page.</p>
            </CardContent>
          </Card>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Proration Management Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Manage subscription prorations, refunds, and plan changes
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-8">
          <div className="flex flex-wrap space-x-1 bg-muted rounded-lg p-1">
            <Button
              variant={activeTab === 'overview' ? 'default' : 'ghost'}
              onClick={() => setActiveTab('overview')}
              className="flex items-center"
            >
              <Settings className="h-4 w-4 mr-2" />
              Overview
            </Button>
            <Button
              variant={activeTab === 'proration' ? 'default' : 'ghost'}
              onClick={() => setActiveTab('proration')}
              className="flex items-center"
            >
              <Calculator className="h-4 w-4 mr-2" />
              Proration
            </Button>
            <Button
              variant={activeTab === 'refunds' ? 'default' : 'ghost'}
              onClick={() => setActiveTab('refunds')}
              className="flex items-center"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refunds
            </Button>
            <Button
              variant={activeTab === 'changes' ? 'default' : 'ghost'}
              onClick={() => setActiveTab('changes')}
              className="flex items-center"
            >
              <ArrowUpDown className="h-4 w-4 mr-2" />
              Changes
            </Button>
            <Button
              variant={activeTab === 'analytics' ? 'default' : 'ghost'}
              onClick={() => setActiveTab('analytics')}
              className="flex items-center"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Analytics
            </Button>
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Quick Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Users</p>
                      <p className="text-lg font-bold">{stats?.totalUsers || 0}</p>
                    </div>
                    <Users className="h-6 w-6 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Active Subs</p>
                      <p className="text-lg font-bold">{stats?.activeSubscriptions || 0}</p>
                    </div>
                    <TrendingUp className="h-6 w-6 text-green-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Monthly Revenue</p>
                      <p className="text-lg font-bold">${stats?.monthlyRevenue || 0}</p>
                    </div>
                    <DollarSign className="h-6 w-6 text-green-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Proration Total</p>
                      <p className="text-lg font-bold">${stats?.totalProrationAmount || 0}</p>
                    </div>
                    <Calculator className="h-6 w-6 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Pending Changes</p>
                      <p className="text-lg font-bold">{stats?.pendingChangeRequests || 0}</p>
                    </div>
                    <Clock className="h-6 w-6 text-orange-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Refunds</p>
                      <p className="text-lg font-bold">${stats?.totalRefunds || 0}</p>
                    </div>
                    <RefreshCw className="h-6 w-6 text-red-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Phase Implementation Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Settings className="h-5 w-5 mr-2" />
                  Stripe Proration System Status
                </CardTitle>
                <CardDescription>
                  Implementation progress for proration system phases
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">Phase 1</h3>
                      <Badge variant="default">Complete</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Webhook monitoring, subscription history, billing events, proration previews
                    </p>
                    <div className="mt-2">
                      <Badge variant="outline" className="text-xs">8 API Endpoints</Badge>
                    </div>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">Phase 2</h3>
                      <Badge variant="default">Complete</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Enhanced proration calculations, subscription changes, refunds, tiers, analytics
                    </p>
                    <div className="mt-2">
                      <Badge variant="outline" className="text-xs">12 API Endpoints</Badge>
                    </div>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">Phase 3</h3>
                      <Badge variant="secondary">In Progress</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Frontend integration, admin UI, user interfaces, analytics dashboards
                    </p>
                    <div className="mt-2">
                      <Badge variant="outline" className="text-xs">UI Components</Badge>
                    </div>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">Phase 4</h3>
                      <Badge variant="outline">Planned</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Advanced automation, workflows, scheduled operations, bulk processing
                    </p>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">Phase 5</h3>
                      <Badge variant="outline">Planned</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Reporting suite, business intelligence, predictive analytics, exports
                    </p>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">Phase 6</h3>
                      <Badge variant="outline">Planned</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Production optimization, scaling, caching, performance monitoring
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('proration')}>
                <CardContent className="p-6 text-center">
                  <Calculator className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                  <h3 className="font-semibold mb-1">Calculate Proration</h3>
                  <p className="text-sm text-muted-foreground">Calculate subscription change prorations</p>
                </CardContent>
              </Card>

              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('refunds')}>
                <CardContent className="p-6 text-center">
                  <RefreshCw className="h-8 w-8 mx-auto mb-2 text-red-600" />
                  <h3 className="font-semibold mb-1">Process Refunds</h3>
                  <p className="text-sm text-muted-foreground">Calculate and process refunds</p>
                </CardContent>
              </Card>

              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('changes')}>
                <CardContent className="p-6 text-center">
                  <ArrowUpDown className="h-8 w-8 mx-auto mb-2 text-orange-600" />
                  <h3 className="font-semibold mb-1">Manage Changes</h3>
                  <p className="text-sm text-muted-foreground">Handle subscription change requests</p>
                </CardContent>
              </Card>

              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('analytics')}>
                <CardContent className="p-6 text-center">
                  <BarChart3 className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                  <h3 className="font-semibold mb-1">View Analytics</h3>
                  <p className="text-sm text-muted-foreground">Analyze proration trends and metrics</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Proration Management Tab */}
        {activeTab === 'proration' && <ProrationManager />}

        {/* Refund Management Tab */}
        {activeTab === 'refunds' && <RefundManager />}

        {/* Subscription Changes Tab */}
        {activeTab === 'changes' && <SubscriptionChangeManager />}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && <ProrationAnalytics />}
      </div>

      <Footer />
    </div>
  );
}