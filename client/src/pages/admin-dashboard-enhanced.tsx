import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, DollarSign, FileText, TrendingUp, Search, Shield, UserCheck, UserX, Activity, BarChart3, Clock, Calendar, Eye, Settings, Flag, Trash2, AlertTriangle, Check, X, Lock, Globe, Zap, Bell, Database, Key, Bot, FileBarChart, Cpu, Network, Timer, CheckCircle, XCircle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

// Utility function to format dates
const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return 'Never';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Invalid date';
  }
};

interface AdminStats {
  totalUsers: number;
  activeSubscriptions: number;
  monthlyRevenue: number;
  newUsersThisMonth: number;
  totalTranscriptions: number;
  totalUsageHours: number;
}

interface EnhancedUserAnalytics {
  totalUsers: number;
  activeUsers: number;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
  averageSessionDuration: number;
  topActivityTypes: Array<{ activityType: string; count: number }>;
  userGrowthTrend: Array<{ date: string; newUsers: number }>;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  lastLoginAt?: string;
  isActive: boolean;
  sessionCount: number;
  lastActivity: string;
  totalTranscriptions: number;
  subscriptionPlan?: string;
}

interface UserSession {
  id: number;
  userId: number;
  sessionId: string;
  ipAddress: string;
  userAgent: string;
  loginAt: string;
  lastActivityAt: string;
  isActive: boolean;
}

interface UserActivity {
  id: number;
  userId: number;
  activityType: string;
  details: any;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

// Phase 4F: Security & Advanced Features Types
interface SecuritySettings {
  id: number;
  twoFactorEnabled: boolean;
  ipRestrictions: string[] | null;
  loginAttemptsThreshold: number;
  sessionTimeout: number;
}

interface LoginAttempt {
  id: number;
  email: string;
  ipAddress: string;
  success: boolean;
  attemptedAt: string;
}

interface ApiRateLimit {
  id: number;
  endpoint: string;
  requestsPerMinute: number;
  requestsPerHour: number;
  isActive: boolean;
  createdAt: string;
}

interface AutomationRule {
  id: number;
  ruleName: string;
  ruleType: string;
  conditions: any;
  actions: any;
  isActive: boolean;
  executionCount: number;
  createdAt: string;
}

interface CustomReport {
  id: number;
  reportName: string;
  reportType: string;
  parameters: any;
  schedule: string | null;
  isActive: boolean;
  createdAt: string;
}

interface AdvancedAnalytics {
  totalApiCalls: number;
  errorRate: number;
  averageResponseTime: number;
  topEndpoints: Array<{ endpoint: string; count: number }>;
  userGrowthRate: number;
  revenueGrowthRate: number;
}

interface AdminSubscription {
  id: number;
  userName: string;
  userEmail: string;
  planName: string;
  planPrice: number;
  status: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  stripeSubscriptionId: string | null;
  createdAt: string;
  cancelAtPeriodEnd: boolean;
}

interface SubscriptionAnalytics {
  totalSubscriptions: number;
  activeSubscriptions: number;
  cancelledSubscriptions: number;
  monthlyRevenue: number;
  yearlyRevenue: number;
  revenueGrowth: number;
  churnRate: number;
  avgRevenuePerUser: number;
  subscriptionsByPlan: Array<{ planName: string; count: number; revenue: number }>;
  recentSubscriptions: Array<{ userName: string; planName: string; amount: number; createdAt: string }>;
}

interface UsageAnalytics {
  totalUsage: { tokens: number; transcriptionMinutes: number };
  averageUsage: { tokens: number; transcriptionMinutes: number };
  heavyUsers: Array<{ userName: string; userEmail: string; tokens: number; transcriptionMinutes: number }>;
  usageTrends: Array<{ month: string; tokens: number; transcriptionMinutes: number }>;
}

interface ContentItem {
  id: number;
  type: string;
  title: string;
  content: string;
  userName: string;
  userEmail: string;
  createdAt: string;
  isFlagged: boolean;
  flagCount: number;
}

interface ContentFlag {
  id: number;
  contentType: string;
  contentId: number;
  flagReason: string;
  flagDescription: string | null;
  status: string;
  userName: string;
  userEmail: string;
  flaggedByName: string | null;
  reviewedByName: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

interface SystemMetrics {
  errorRate: number;
  avgResponseTime: number;
  storageUsage: number;
  totalApiCalls: number;
  recentErrors: Array<{ errorType: string; count: number }>;
}

// Phase 4F Interfaces
interface SecuritySettings {
  id: number;
  adminId: number;
  twoFactorEnabled: boolean;
  ipRestrictions: string[] | null;
  lastTwoFactorSetup: string | null;
  createdAt: string;
  updatedAt: string;
}

interface LoginAttempt {
  id: number;
  email: string;
  ipAddress: string;
  userAgent: string | null;
  success: boolean;
  failureReason: string | null;
  attemptedAt: string;
  userId: number | null;
}

interface ApiRateLimit {
  id: number;
  userId: number | null;
  endpoint: string;
  requestsPerMinute: number;
  requestsPerHour: number;
  requestsPerDay: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AutomationRule {
  id: number;
  ruleName: string;
  ruleType: string;
  conditions: any;
  actions: any;
  isActive: boolean;
  lastExecuted: string | null;
  executionCount: number;
  createdById: number;
  createdAt: string;
  updatedAt: string;
}

interface CustomReport {
  id: number;
  reportName: string;
  reportType: string;
  parameters: any;
  schedule: string | null;
  recipientEmails: string[] | null;
  isActive: boolean;
  lastGenerated: string | null;
  createdById: number;
  createdAt: string;
  updatedAt: string;
}

interface AdvancedAnalytics {
  totalApiCalls: number;
  errorRate: number;
  averageResponseTime: number;
  topEndpoints: Array<{ endpoint: string; count: number }>;
  userGrowthRate: number;
  revenueGrowthRate: number;
}

export default function AdminDashboardEnhanced() {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Phase 4D: Content Moderation State
  const [contentSearchTerm, setContentSearchTerm] = useState('');
  const [contentTypeFilter, setContentTypeFilter] = useState('all');
  
  // Phase 4F: Security & Advanced Features State
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings | null>(null);
  const [newIpAddress, setNewIpAddress] = useState('');
  const [newRateLimitEndpoint, setNewRateLimitEndpoint] = useState('');
  const [newRuleName, setNewRuleName] = useState('');
  const [newReportName, setNewReportName] = useState('');

  // Fetch basic admin stats
  const { data: adminStats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ['/api/admin/stats'],
    queryFn: () => apiRequest('/api/admin/stats'),
  });

  // Fetch enhanced user analytics
  const { data: analytics, isLoading: analyticsLoading } = useQuery<EnhancedUserAnalytics>({
    queryKey: ['/api/admin/users/analytics'],
    queryFn: () => apiRequest('/api/admin/users/analytics'),
  });

  // Phase 4C: Subscription Management Queries
  const { data: subscriptions, isLoading: subscriptionsLoading } = useQuery<AdminSubscription[]>({
    queryKey: ['/api/admin/subscriptions'],
    queryFn: () => apiRequest('/api/admin/subscriptions'),
  });

  const { data: subscriptionAnalytics, isLoading: subAnalyticsLoading } = useQuery<SubscriptionAnalytics>({
    queryKey: ['/api/admin/subscriptions/analytics'],
    queryFn: () => apiRequest('/api/admin/subscriptions/analytics'),
  });

  const { data: usageAnalytics, isLoading: usageAnalyticsLoading } = useQuery<UsageAnalytics>({
    queryKey: ['/api/admin/usage/analytics'],
    queryFn: () => apiRequest('/api/admin/usage/analytics'),
  });

  // Phase 4D: Content Moderation Queries
  const { data: contentItems, isLoading: contentLoading } = useQuery<ContentItem[]>({
    queryKey: ['/api/admin/content', contentSearchTerm, contentTypeFilter],
    queryFn: () => apiRequest(`/api/admin/content?search=${encodeURIComponent(contentSearchTerm)}&contentType=${contentTypeFilter === 'all' ? '' : contentTypeFilter}`),
  });

  const { data: contentFlags, isLoading: flagsLoading } = useQuery<ContentFlag[]>({
    queryKey: ['/api/admin/content/flags'],
    queryFn: () => apiRequest('/api/admin/content/flags'),
  });

  const { data: systemMetrics, isLoading: metricsLoading } = useQuery<SystemMetrics>({
    queryKey: ['/api/admin/system/metrics'],
    queryFn: () => apiRequest('/api/admin/system/metrics'),
  });

  // Phase 4F: Security & Advanced Features Queries
  const { data: loginAttempts } = useQuery<LoginAttempt[]>({
    queryKey: ['/api/admin/security/login-attempts'],
    queryFn: () => apiRequest('/api/admin/security/login-attempts'),
  });

  const { data: apiRateLimits } = useQuery<ApiRateLimit[]>({
    queryKey: ['/api/admin/api/rate-limits'],
    queryFn: () => apiRequest('/api/admin/api/rate-limits'),
  });

  const { data: automationRules } = useQuery<AutomationRule[]>({
    queryKey: ['/api/admin/automation/rules'],
    queryFn: () => apiRequest('/api/admin/automation/rules'),
  });

  const { data: customReports } = useQuery<CustomReport[]>({
    queryKey: ['/api/admin/reports/custom'],
    queryFn: () => apiRequest('/api/admin/reports/custom'),
  });

  const { data: advancedAnalytics } = useQuery<AdvancedAnalytics>({
    queryKey: ['/api/admin/analytics/advanced'],
    queryFn: () => apiRequest('/api/admin/analytics/advanced'),
  });

  // Phase 4D: Content Moderation Functions
  const handleFlagContent = async (contentType: string, contentId: number, flagReason: string, flagDescription?: string) => {
    try {
      await apiRequest(`/api/admin/content/${contentType}/${contentId}/flag`, {
        method: 'POST',
        body: JSON.stringify({ flagReason, flagDescription }),
        headers: {
          'Content-Type': 'application/json'
        }
      });
      // Refresh data
      window.location.reload();
    } catch (error) {
      console.error('Error flagging content:', error);
      alert('Error flagging content');
    }
  };

  const handleDeleteContent = async (contentType: string, contentId: number) => {
    if (!confirm('Are you sure you want to delete this content? This action cannot be undone.')) {
      return;
    }
    
    try {
      await apiRequest(`/api/admin/content/${contentType}/${contentId}`, {
        method: 'DELETE'
      });
      // Refresh data
      window.location.reload();
    } catch (error) {
      console.error('Error deleting content:', error);
      alert('Error deleting content');
    }
  };

  const handleReviewFlag = async (flagId: number, status: string, reviewNotes?: string) => {
    try {
      await apiRequest(`/api/admin/content/flags/${flagId}/review`, {
        method: 'POST',
        body: JSON.stringify({ status, reviewNotes }),
        headers: {
          'Content-Type': 'application/json'
        }
      });
      // Refresh data
      window.location.reload();
    } catch (error) {
      console.error('Error reviewing flag:', error);
      alert('Error reviewing flag');
    }
  };

  // Fetch users with enhanced search
  const { data: usersData, isLoading: usersLoading } = useQuery<{users: User[], total: number}>({
    queryKey: ['/api/admin/users/search', searchTerm, roleFilter],
    queryFn: () => apiRequest(`/api/admin/users/search?search=${encodeURIComponent(searchTerm)}&role=${roleFilter === 'all' ? '' : roleFilter}&limit=50&offset=0`),
  });

  // Fetch user sessions when user is selected
  const { data: userSessions } = useQuery<UserSession[]>({
    queryKey: ['/api/admin/users', selectedUser?.id, 'sessions'],
    queryFn: () => apiRequest(`/api/admin/users/${selectedUser?.id}/sessions`),
    enabled: !!selectedUser,
  });

  // Fetch user activity when user is selected
  const { data: userActivity } = useQuery<UserActivity[]>({
    queryKey: ['/api/admin/users', selectedUser?.id, 'activity'],
    queryFn: () => apiRequest(`/api/admin/users/${selectedUser?.id}/activity?limit=20`),
    enabled: !!selectedUser,
  });

  const handleRoleUpdate = async (userId: number, newRole: string) => {
    try {
      await apiRequest(`/api/admin/users/${userId}/role`, {
        method: 'POST',
        body: JSON.stringify({ role: newRole }),
        headers: {
          'Content-Type': 'application/json'
        }
      });
      // Refresh data
      window.location.reload();
    } catch (error) {
      console.error('Error updating role:', error);
      alert('Error updating the role');
    }
  };

  const handleStatusUpdate = async (userId: number, action: 'suspend' | 'activate') => {
    try {
      await apiRequest(`/api/admin/users/${userId}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      // Refresh data
      window.location.reload();
    } catch (error) {
      console.error('Error updating status:', error);
      alert(`Error ${action}ing user`);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString() + ' ' + new Date(dateString).toLocaleTimeString();
  };

  const formatActivityType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  if (statsLoading || analyticsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading admin dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600 mt-2">Phase 4F: Security & Advanced Features</p>
          </div>
          <div className="flex items-center gap-4">
            <Button 
              variant="outline"
              onClick={() => window.location.href = '/admin/proration'}
              className="flex items-center gap-2"
            >
              <DollarSign className="w-4 h-4" />
              Proration Manager
            </Button>
            <Badge variant="secondary" className="px-3 py-1">
              <Shield className="w-4 h-4 mr-2" />
              Super Admin
            </Badge>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:grid-cols-12">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
            <TabsTrigger value="moderation">Content</TabsTrigger>
            <TabsTrigger value="audit">Audit Trail</TabsTrigger>
            <TabsTrigger value="announcements">Announcements</TabsTrigger>
            <TabsTrigger value="features">Features</TabsTrigger>
            <TabsTrigger value="database">Database</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="api">API</TabsTrigger>
            <TabsTrigger value="automation">Automation</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{adminStats?.totalUsers || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {analytics?.newUsersThisMonth || 0} new this month
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics?.activeUsers || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Active in last 7 days
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Subscriptions</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{adminStats?.activeSubscriptions || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Active paid plans
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Transcriptions</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{adminStats?.totalTranscriptions || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    Total processed files
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Top Activity Types */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Top User Activities (Last 30 Days)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {analytics?.topActivityTypes?.length ? (
                  <div className="space-y-3">
                    {analytics.topActivityTypes.map((activity, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <span className="font-medium">{formatActivityType(activity.activityType)}</span>
                        <Badge variant="outline">{activity.count} actions</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No activity data available</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            {/* Search and Filters */}
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-6">
                  <div className="flex-1">
                    <Input
                      placeholder="Search users by name or email..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Filter by role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="super_admin">Super Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Users Table */}
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="grid grid-cols-7 gap-4 text-sm font-medium text-gray-700">
                      <span>User</span>
                      <span>Role</span>
                      <span>Plan</span>
                      <span>Transcriptions</span>
                      <span>Last Active</span>
                      <span>Status</span>
                      <span>Actions</span>
                    </div>
                  </div>
                  <div className="divide-y">
                    {usersLoading ? (
                      <div className="p-4 text-center text-gray-500">Loading users...</div>
                    ) : usersData?.users?.length ? (
                      usersData.users.map((user) => (
                        <div key={user.id} className="px-4 py-3 hover:bg-gray-50">
                          <div className="grid grid-cols-7 gap-4 items-center text-sm">
                            <div>
                              <div className="font-medium text-gray-900">{user.name}</div>
                              <div className="text-gray-500">{user.email}</div>
                            </div>
                            <Badge 
                              variant={user.role === 'super_admin' ? 'destructive' : user.role === 'admin' ? 'default' : 'secondary'}
                            >
                              {user.role}
                            </Badge>
                            <span className="text-gray-700">{user.subscriptionPlan || 'Free'}</span>
                            <span className="text-gray-700">{user.totalTranscriptions}</span>
                            <span className="text-gray-700">
                              {user.lastActivity ? formatDate(user.lastActivity) : 'Never'}
                            </span>
                            <Badge variant={user.isActive ? 'default' : 'destructive'}>
                              {user.isActive ? 'Active' : 'Suspended'}
                            </Badge>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedUser(user)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Select
                                value={user.role}
                                onValueChange={(role) => handleRoleUpdate(user.id, role)}
                              >
                                <SelectTrigger className="w-24 h-8">
                                  <Settings className="w-4 h-4" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="user">User</SelectItem>
                                  <SelectItem value="admin">Admin</SelectItem>
                                  <SelectItem value="super_admin">Super Admin</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button
                                size="sm"
                                variant={user.isActive ? "destructive" : "default"}
                                onClick={() => handleStatusUpdate(user.id, user.isActive ? 'suspend' : 'activate')}
                              >
                                {user.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-gray-500">No users found</div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* User Detail Modal */}
            {selectedUser && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>User Details: {selectedUser.name}</span>
                    <Button variant="outline" onClick={() => setSelectedUser(null)}>
                      Close
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* User Sessions */}
                    <div>
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Active Sessions ({userSessions?.length || 0})
                      </h3>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {userSessions?.map((session) => (
                          <div key={session.id} className="p-3 border rounded text-sm">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="font-medium">IP: {session.ipAddress}</div>
                                <div className="text-gray-500 text-xs">
                                  Last active: {formatDate(session.lastActivityAt)}
                                </div>
                              </div>
                              <Badge variant={session.isActive ? 'default' : 'secondary'}>
                                {session.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                            </div>
                          </div>
                        )) || <div className="text-gray-500">No active sessions</div>}
                      </div>
                    </div>

                    {/* User Activity */}
                    <div>
                      <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Activity className="w-4 h-4" />
                        Recent Activity
                      </h3>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {userActivity?.map((activity) => (
                          <div key={activity.id} className="p-3 border rounded text-sm">
                            <div className="font-medium">{formatActivityType(activity.activityType)}</div>
                            <div className="text-gray-500 text-xs">
                              {formatDate(activity.createdAt)} from {activity.ipAddress}
                            </div>
                          </div>
                        )) || <div className="text-gray-500">No recent activity</div>}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    New Users This Week
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600">
                    {analytics?.newUsersThisWeek || 0}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    New Users This Month
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600">
                    {analytics?.newUsersThisMonth || 0}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Avg Session Duration
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-purple-600">
                    {analytics?.averageSessionDuration || 0}m
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Subscriptions Tab - Phase 4C */}
          <TabsContent value="subscriptions" className="space-y-6">
            {/* Subscription Analytics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Subscriptions</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{subscriptionAnalytics?.totalSubscriptions || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {subscriptionAnalytics?.activeSubscriptions || 0} active
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${subscriptionAnalytics?.monthlyRevenue?.toFixed(2) || '0.00'}</div>
                  <p className="text-xs text-muted-foreground">
                    {(subscriptionAnalytics?.revenueGrowth ?? 0) > 0 ? '+' : ''}{subscriptionAnalytics?.revenueGrowth?.toFixed(1) ?? '0.0'}% vs last month
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Churn Rate</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{subscriptionAnalytics?.churnRate?.toFixed(1) || 0}%</div>
                  <p className="text-xs text-muted-foreground">
                    {subscriptionAnalytics?.cancelledSubscriptions || 0} cancelled
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Revenue Per User</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${subscriptionAnalytics?.avgRevenuePerUser?.toFixed(2) || '0.00'}</div>
                  <p className="text-xs text-muted-foreground">
                    Per active subscriber
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Subscription Plans Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Subscriptions by Plan</CardTitle>
                </CardHeader>
                <CardContent>
                  {subscriptionAnalytics?.subscriptionsByPlan?.map((plan, index) => (
                    <div key={index} className="flex justify-between items-center py-2 border-b last:border-b-0">
                      <span className="font-medium">{plan.planName}</span>
                      <div className="text-right">
                        <div className="font-bold">{plan.count} users</div>
                        <div className="text-sm text-gray-500">${plan.revenue.toFixed(2)}/month</div>
                      </div>
                    </div>
                  )) || <div className="text-center py-4 text-gray-500">No subscription data available</div>}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Subscriptions</CardTitle>
                </CardHeader>
                <CardContent>
                  {subscriptionAnalytics?.recentSubscriptions?.slice(0, 5).map((sub, index) => (
                    <div key={index} className="flex justify-between items-center py-2 border-b last:border-b-0">
                      <div>
                        <div className="font-medium">{sub.userName}</div>
                        <div className="text-sm text-gray-500">{sub.planName}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">${sub.amount.toFixed(2)}</div>
                        <div className="text-sm text-gray-500">{new Date(sub.createdAt).toLocaleDateString()}</div>
                      </div>
                    </div>
                  )) || <div className="text-center py-4 text-gray-500">No recent subscriptions</div>}
                </CardContent>
              </Card>
            </div>

            {/* All Subscriptions Table */}
            <Card>
              <CardHeader>
                <CardTitle>All Subscriptions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="min-w-full table-auto">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 px-4">User</th>
                        <th className="text-left py-2 px-4">Plan</th>
                        <th className="text-left py-2 px-4">Status</th>
                        <th className="text-left py-2 px-4">Price</th>
                        <th className="text-left py-2 px-4">Period End</th>
                        <th className="text-left py-2 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscriptions?.map((subscription) => (
                        <tr key={subscription.id} className="border-b hover:bg-gray-50">
                          <td className="py-2 px-4">
                            <div>
                              <div className="font-medium">{subscription.userName}</div>
                              <div className="text-sm text-gray-500">{subscription.userEmail}</div>
                            </div>
                          </td>
                          <td className="py-2 px-4">{subscription.planName}</td>
                          <td className="py-2 px-4">
                            <Badge variant={subscription.status === 'active' ? 'default' : 'secondary'}>
                              {subscription.status}
                              {subscription.cancelAtPeriodEnd && ' (Ending)'}
                            </Badge>
                          </td>
                          <td className="py-2 px-4">${subscription.planPrice.toFixed(2)}</td>
                          <td className="py-2 px-4">
                            {subscription.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="py-2 px-4">
                            <div className="flex gap-2">
                              {subscription.status === 'active' && (
                                <Button 
                                  size="sm" 
                                  variant="destructive"
                                  onClick={() => {
                                    if (confirm('Are you sure you want to cancel this subscription?')) {
                                      // Handle subscription cancellation
                                      console.log('Cancel subscription:', subscription.id);
                                    }
                                  }}
                                >
                                  Cancel
                                </Button>
                              )}
                              {subscription.status === 'cancelled' && (
                                <Button 
                                  size="sm" 
                                  variant="default"
                                  onClick={() => {
                                    if (confirm('Are you sure you want to reactivate this subscription?')) {
                                      // Handle subscription reactivation
                                      console.log('Reactivate subscription:', subscription.id);
                                    }
                                  }}
                                >
                                  Reactivate
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )) || (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-gray-500">
                            {subscriptionsLoading ? 'Loading subscriptions...' : 'No subscriptions found'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Usage Analytics */}
            <Card>
              <CardHeader>
                <CardTitle>Usage Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold mb-3">Current Month Usage</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Total Tokens:</span>
                        <span className="font-bold">{usageAnalytics?.totalUsage?.tokens?.toLocaleString() || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Minutes:</span>
                        <span className="font-bold">{usageAnalytics?.totalUsage?.transcriptionMinutes?.toLocaleString() || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Avg Tokens/User:</span>
                        <span className="font-bold">{usageAnalytics?.averageUsage?.tokens?.toLocaleString() || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Avg Minutes/User:</span>
                        <span className="font-bold">{usageAnalytics?.averageUsage?.transcriptionMinutes?.toLocaleString() || 0}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-semibold mb-3">Top Users by Usage</h4>
                    <div className="space-y-2">
                      {usageAnalytics?.heavyUsers?.slice(0, 5).map((user, index) => (
                        <div key={index} className="flex justify-between text-sm">
                          <span>{user.userName}</span>
                          <span>{(user.tokens + user.transcriptionMinutes).toLocaleString()} total</span>
                        </div>
                      )) || <div className="text-sm text-gray-500">No usage data available</div>}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Phase 4D: Content Moderation Tab */}
          <TabsContent value="moderation" className="space-y-6">
            {/* Content Review Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Content Review Interface
                </CardTitle>
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <Input
                      placeholder="Search content..."
                      value={contentSearchTerm}
                      onChange={(e) => setContentSearchTerm(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <div className="w-full sm:w-48">
                    <Select value={contentTypeFilter} onValueChange={setContentTypeFilter}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Content Types</SelectItem>
                        <SelectItem value="transcription">Transcriptions</SelectItem>
                        <SelectItem value="document">Documents</SelectItem>
                        <SelectItem value="saved_content">Saved Content</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {contentLoading ? (
                  <div className="p-8 text-center">Loading content...</div>
                ) : contentItems && contentItems.length > 0 ? (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {contentItems.map((item) => (
                      <div key={`${item.type}-${item.id}`} className="border rounded-lg p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant={item.type === 'transcription' ? 'default' : item.type === 'document' ? 'secondary' : 'outline'}>
                                {item.type.replace('_', ' ').toUpperCase()}
                              </Badge>
                              {item.isFlagged && (
                                <Badge variant="destructive">
                                  <Flag className="w-3 h-3 mr-1" />
                                  {item.flagCount} flag{item.flagCount !== 1 ? 's' : ''}
                                </Badge>
                              )}
                            </div>
                            <h4 className="font-semibold mb-1">{item.title}</h4>
                            <p className="text-sm text-gray-600 mb-2">{item.content}</p>
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              <span>By: {item.userName}</span>
                              <span>Email: {item.userEmail}</span>
                              <span>Created: {formatDate(item.createdAt)}</span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleFlagContent(item.type, item.id, 'inappropriate_content', 'Admin review required')}
                            >
                              <Flag className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteContent(item.type, item.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-gray-500">No content found</div>
                )}
              </CardContent>
            </Card>

            {/* Flagged Content Queue */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  Flagged Content Queue ({contentFlags?.filter(f => f.status === 'pending').length || 0})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {flagsLoading ? (
                  <div className="p-8 text-center">Loading flags...</div>
                ) : contentFlags && contentFlags.length > 0 ? (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {contentFlags.filter(flag => flag.status === 'pending').map((flag) => (
                      <div key={flag.id} className="border rounded-lg p-4 bg-yellow-50">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="destructive">
                                {flag.contentType.replace('_', ' ').toUpperCase()}
                              </Badge>
                              <Badge variant="outline">{flag.flagReason}</Badge>
                            </div>
                            <p className="text-sm mb-2">{flag.flagDescription}</p>
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              <span>Content Owner: {flag.userName}</span>
                              <span>Flagged: {formatDate(flag.createdAt)}</span>
                              {flag.flaggedByName && <span>By: {flag.flaggedByName}</span>}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleReviewFlag(flag.id, 'approved', 'Content approved after review')}
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleReviewFlag(flag.id, 'rejected', 'Content rejected due to policy violation')}
                            >
                              <X className="w-4 h-4 mr-1" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-gray-500">No pending flags</div>
                )}
              </CardContent>
            </Card>

            {/* System Monitoring */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  System Monitoring
                </CardTitle>
              </CardHeader>
              <CardContent>
                {metricsLoading ? (
                  <div className="p-8 text-center">Loading metrics...</div>
                ) : systemMetrics ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="p-4 border rounded-lg">
                      <div className="text-2xl font-bold text-red-600">{systemMetrics.errorRate}%</div>
                      <div className="text-sm text-gray-500">Error Rate (24h)</div>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">{systemMetrics.avgResponseTime}ms</div>
                      <div className="text-sm text-gray-500">Avg Response Time</div>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <div className="text-2xl font-bold text-green-600">{systemMetrics.storageUsage}MB</div>
                      <div className="text-sm text-gray-500">Storage Usage</div>
                    </div>
                    <div className="p-4 border rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">{systemMetrics.totalApiCalls?.toLocaleString()}</div>
                      <div className="text-sm text-gray-500">API Calls (24h)</div>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center text-gray-500">No metrics available</div>
                )}

                {systemMetrics?.recentErrors && systemMetrics.recentErrors.length > 0 && (
                  <div className="mt-6">
                    <h4 className="font-semibold mb-3">Recent Error Types</h4>
                    <div className="space-y-2">
                      {systemMetrics.recentErrors.map((error, index) => (
                        <div key={index} className="flex justify-between items-center p-2 border rounded">
                          <span className="text-sm">{error.errorType}</span>
                          <Badge variant="destructive">{error.count}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Phase 4E: Admin Activity Audit Tab */}
          <TabsContent value="audit" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Admin Activity Audit Trail
                </CardTitle>
              </CardHeader>
              <CardContent>
                <AdminActivityAudit />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Phase 4E: System Announcements Tab */}
          <TabsContent value="announcements" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  System Announcements
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SystemAnnouncements />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Phase 4E: Feature Flags Tab */}
          <TabsContent value="features" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Flag className="w-5 h-5" />
                  Feature Flag Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <FeatureFlags />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Phase 4E: Database Administration Tab */}
          <TabsContent value="database" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Database Administration
                </CardTitle>
              </CardHeader>
              <CardContent>
                <DatabaseAdministration />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Phase 4F: Security Tab */}
          <TabsContent value="security" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock className="w-5 h-5" />
                    Two-Factor Authentication
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Status</span>
                      <Badge variant="outline">Disabled</Badge>
                    </div>
                    <Button className="w-full" variant="outline">
                      Enable 2FA
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="w-5 h-5" />
                    IP Restrictions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter IP address"
                        value={newIpAddress}
                        onChange={(e) => setNewIpAddress(e.target.value)}
                      />
                      <Button size="sm">Add</Button>
                    </div>
                    <div className="text-sm text-gray-500">
                      No IP restrictions configured
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Login Attempts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-2xl font-bold">
                      {loginAttempts?.filter(a => !a.success).length || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Failed attempts (24h)
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Login Attempts */}
            {loginAttempts && loginAttempts.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Recent Login Attempts</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {loginAttempts.slice(0, 10).map((attempt) => (
                      <div key={attempt.id} className="flex items-center justify-between p-2 border rounded">
                        <div>
                          <div className="font-medium">{attempt.email}</div>
                          <div className="text-sm text-gray-500">{attempt.ipAddress}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={attempt.success ? "default" : "destructive"}>
                            {attempt.success ? "Success" : "Failed"}
                          </Badge>
                          <span className="text-xs text-gray-500">
                            {formatDate(attempt.attemptedAt)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Phase 4F: API Management Tab */}
          <TabsContent value="api" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Network className="w-5 h-5" />
                    API Rate Limits
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter endpoint"
                        value={newRateLimitEndpoint}
                        onChange={(e) => setNewRateLimitEndpoint(e.target.value)}
                      />
                      <Button size="sm">Add Limit</Button>
                    </div>
                    <div className="space-y-2">
                      {apiRateLimits?.map((limit) => (
                        <div key={limit.id} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <div className="font-medium">{limit.endpoint}</div>
                            <div className="text-sm text-gray-500">
                              {limit.requestsPerMinute}/min, {limit.requestsPerHour}/hr
                            </div>
                          </div>
                          <Badge variant={limit.isActive ? "default" : "secondary"}>
                            {limit.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      )) || <div className="text-sm text-gray-500">No rate limits configured</div>}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    API Usage Stats
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold">{advancedAnalytics?.totalApiCalls || 0}</div>
                        <p className="text-xs text-muted-foreground">Total API Calls</p>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold">{advancedAnalytics?.errorRate || 0}%</div>
                        <p className="text-xs text-muted-foreground">Error Rate</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{advancedAnalytics?.averageResponseTime || 0}ms</div>
                      <p className="text-xs text-muted-foreground">Avg Response Time</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Phase 4F: Automation Tab */}
          <TabsContent value="automation" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="w-5 h-5" />
                    Automation Rules
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter rule name"
                        value={newRuleName}
                        onChange={(e) => setNewRuleName(e.target.value)}
                      />
                      <Button size="sm">Create Rule</Button>
                    </div>
                    <div className="space-y-2">
                      {automationRules?.map((rule) => (
                        <div key={rule.id} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <div className="font-medium">{rule.ruleName}</div>
                            <div className="text-sm text-gray-500">
                              {rule.ruleType} • Executed {rule.executionCount} times
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={rule.isActive ? "default" : "secondary"}>
                              {rule.isActive ? "Active" : "Inactive"}
                            </Badge>
                            <Button size="sm" variant="outline">Execute</Button>
                          </div>
                        </div>
                      )) || <div className="text-sm text-gray-500">No automation rules configured</div>}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Timer className="w-5 h-5" />
                    Scheduled Tasks
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-center py-8 text-gray-500">
                      <p>Scheduled task management</p>
                      <p className="text-sm mt-2">Monitor and manage automated system tasks</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Phase 4F: Advanced Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Growth Metrics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-2xl font-bold text-green-600">
                      +{advancedAnalytics?.userGrowthRate || 0}%
                    </div>
                    <p className="text-xs text-muted-foreground">User Growth Rate</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5" />
                    Revenue Growth
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-2xl font-bold text-green-600">
                      +{advancedAnalytics?.revenueGrowthRate || 0}%
                    </div>
                    <p className="text-xs text-muted-foreground">Revenue Growth Rate</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileBarChart className="w-5 h-5" />
                    Custom Reports
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Report name"
                        value={newReportName}
                        onChange={(e) => setNewReportName(e.target.value)}
                      />
                      <Button size="sm">Create</Button>
                    </div>
                    <div className="space-y-2">
                      {customReports?.map((report) => (
                        <div key={report.id} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <div className="font-medium">{report.reportName}</div>
                            <div className="text-sm text-gray-500">
                              {report.reportType} • {report.schedule || 'Manual'}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={report.isActive ? "default" : "secondary"}>
                              {report.isActive ? "Active" : "Inactive"}
                            </Badge>
                            <Button size="sm" variant="outline">Generate</Button>
                          </div>
                        </div>
                      )) || <div className="text-sm text-gray-500">No custom reports configured</div>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Top Endpoints */}
            {advancedAnalytics?.topEndpoints && (
              <Card>
                <CardHeader>
                  <CardTitle>Top API Endpoints</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {advancedAnalytics.topEndpoints.map((endpoint, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded">
                        <code className="text-sm">{endpoint.endpoint}</code>
                        <Badge variant="outline">{endpoint.count} calls</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Phase 4E Component Implementations

function AdminActivityAudit() {
  const { data: auditData, isLoading } = useQuery<Array<{
    id: number;
    adminName: string;
    adminEmail: string;
    actionType: string;
    targetType: string | null;
    targetId: number | null;
    details: any;
    ipAddress: string | null;
    createdAt: string;
  }>>({
    queryKey: ['/api/admin/audit/activity'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: auditStats } = useQuery<{
    totalActions: number;
    actionsToday: number;
    actionsThisWeek: number;
    activeAdmins: number;
    topActionTypes: Array<{ actionType: string; count: number }>;
  }>({
    queryKey: ['/api/admin/audit/stats'],
    refetchInterval: 30000,
  });

  if (isLoading) {
    return <div className="p-4 text-center text-gray-500">Loading audit trail...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Audit Statistics */}
      {auditStats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{auditStats.totalActions}</div>
              <p className="text-xs text-muted-foreground">Total Actions</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{auditStats.actionsToday}</div>
              <p className="text-xs text-muted-foreground">Actions Today</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{auditStats.actionsThisWeek}</div>
              <p className="text-xs text-muted-foreground">This Week</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{auditStats.activeAdmins}</div>
              <p className="text-xs text-muted-foreground">Active Admins</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-sm font-medium">Top Action</div>
              <p className="text-xs text-muted-foreground">
                {auditStats.topActionTypes[0]?.actionType || 'None'}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Audit Trail */}
      <div className="border rounded-lg overflow-hidden">
        <div className="bg-gray-50 px-4 py-3 border-b">
          <div className="grid grid-cols-6 gap-4 text-sm font-medium text-gray-700">
            <span>Admin</span>
            <span>Action</span>
            <span>Target</span>
            <span>IP Address</span>
            <span>Details</span>
            <span>Time</span>
          </div>
        </div>
        <div className="divide-y max-h-96 overflow-y-auto">
          {auditData?.map((activity: any) => (
            <div key={activity.id} className="px-4 py-3 hover:bg-gray-50">
              <div className="grid grid-cols-6 gap-4 items-center text-sm">
                <div>
                  <div className="font-medium">{activity.adminName}</div>
                  <div className="text-gray-500 text-xs">{activity.adminEmail}</div>
                </div>
                <Badge variant="outline">{activity.actionType}</Badge>
                <span className="text-gray-700">
                  {activity.targetType && activity.targetId 
                    ? `${activity.targetType}:${activity.targetId}` 
                    : activity.targetType || 'system'}
                </span>
                <span className="text-gray-600 text-xs">{activity.ipAddress || 'N/A'}</span>
                <span className="text-gray-600 text-xs">
                  {activity.details ? JSON.stringify(activity.details).substring(0, 50) + '...' : 'N/A'}
                </span>
                <span className="text-gray-500 text-xs">{formatDate(activity.createdAt)}</span>
              </div>
            </div>
          )) || <div className="p-4 text-center text-gray-500">No audit data available</div>}
        </div>
      </div>
    </div>
  );
}

function SystemAnnouncements() {
  const [createMode, setCreateMode] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetUsers, setTargetUsers] = useState('all');

  const { data: announcements, isLoading, refetch } = useQuery<Array<{
    id: number;
    title: string;
    content: string;
    targetUsers: string;
    isActive: boolean;
    adminName: string;
    createdAt: string;
  }>>({
    queryKey: ['/api/admin/announcements'],
    refetchInterval: 30000,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/admin/announcements', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      setCreateMode(false);
      setTitle('');
      setContent('');
      setTargetUsers('all');
      refetch();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: any) => apiRequest(`/api/admin/announcements/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: () => refetch()
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/admin/announcements/${id}`, { method: 'DELETE' }),
    onSuccess: () => refetch()
  });

  if (isLoading) {
    return <div className="p-4 text-center text-gray-500">Loading announcements...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Create Announcement */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">System Announcements</h3>
        <Button onClick={() => setCreateMode(!createMode)}>
          {createMode ? 'Cancel' : 'Create Announcement'}
        </Button>
      </div>

      {createMode && (
        <Card>
          <CardContent className="p-4 space-y-4">
            <Input
              placeholder="Announcement title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="w-full p-3 border rounded-md"
              rows={4}
              placeholder="Announcement content..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <Select value={targetUsers} onValueChange={setTargetUsers}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="free">Free Users</SelectItem>
                <SelectItem value="premium">Premium Users</SelectItem>
                <SelectItem value="enterprise">Enterprise Users</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              onClick={() => createMutation.mutate({ title, content, targetUsers })}
              disabled={!title || !content || createMutation.isPending}
            >
              {createMutation.isPending ? 'Creating...' : 'Create Announcement'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Announcements List */}
      <div className="space-y-4">
        {announcements?.map((announcement: any) => (
          <Card key={announcement.id}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className="font-semibold">{announcement.title}</h4>
                  <p className="text-gray-600 mt-2">{announcement.content}</p>
                  <div className="flex gap-4 mt-3 text-sm text-gray-500">
                    <span>Target: {announcement.targetUsers}</span>
                    <span>By: {announcement.adminName}</span>
                    <span>Created: {formatDate(announcement.createdAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={announcement.isActive ? 'default' : 'secondary'}>
                    {announcement.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateMutation.mutate({ 
                      id: announcement.id, 
                      isActive: !announcement.isActive 
                    })}
                  >
                    {announcement.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteMutation.mutate(announcement.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )) || <div className="text-center text-gray-500">No announcements created</div>}
      </div>
    </div>
  );
}

function FeatureFlags() {
  const [createMode, setCreateMode] = useState(false);
  const [flagName, setFlagName] = useState('');
  const [description, setDescription] = useState('');

  const { data: flags, isLoading, refetch } = useQuery<Array<{
    id: number;
    flagName: string;
    isEnabled: boolean;
    description: string | null;
    createdByName: string | null;
    createdAt: string;
  }>>({
    queryKey: ['/api/admin/feature-flags'],
    refetchInterval: 30000,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/admin/feature-flags', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      setCreateMode(false);
      setFlagName('');
      setDescription('');
      refetch();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: any) => apiRequest(`/api/admin/feature-flags/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: () => refetch()
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/admin/feature-flags/${id}`, { method: 'DELETE' }),
    onSuccess: () => refetch()
  });

  if (isLoading) {
    return <div className="p-4 text-center text-gray-500">Loading feature flags...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Create Feature Flag */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Feature Flags</h3>
        <Button onClick={() => setCreateMode(!createMode)}>
          {createMode ? 'Cancel' : 'Create Feature Flag'}
        </Button>
      </div>

      {createMode && (
        <Card>
          <CardContent className="p-4 space-y-4">
            <Input
              placeholder="Feature flag name (e.g., enable_new_ui)..."
              value={flagName}
              onChange={(e) => setFlagName(e.target.value)}
            />
            <Input
              placeholder="Description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button 
              onClick={() => createMutation.mutate({ flagName, description, isEnabled: false })}
              disabled={!flagName || createMutation.isPending}
            >
              {createMutation.isPending ? 'Creating...' : 'Create Feature Flag'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Feature Flags List */}
      <div className="border rounded-lg overflow-hidden">
        <div className="bg-gray-50 px-4 py-3 border-b">
          <div className="grid grid-cols-5 gap-4 text-sm font-medium text-gray-700">
            <span>Flag Name</span>
            <span>Status</span>
            <span>Description</span>
            <span>Created By</span>
            <span>Actions</span>
          </div>
        </div>
        <div className="divide-y">
          {flags?.map((flag: any) => (
            <div key={flag.id} className="px-4 py-3 hover:bg-gray-50">
              <div className="grid grid-cols-5 gap-4 items-center text-sm">
                <code className="bg-gray-100 px-2 py-1 rounded text-xs">{flag.flagName}</code>
                <Badge variant={flag.isEnabled ? 'default' : 'secondary'}>
                  {flag.isEnabled ? 'Enabled' : 'Disabled'}
                </Badge>
                <span className="text-gray-600">{flag.description || 'No description'}</span>
                <span className="text-gray-500">{flag.createdByName || 'System'}</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateMutation.mutate({ 
                      id: flag.id, 
                      isEnabled: !flag.isEnabled 
                    })}
                  >
                    {flag.isEnabled ? 'Disable' : 'Enable'}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteMutation.mutate(flag.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          )) || <div className="p-4 text-center text-gray-500">No feature flags created</div>}
        </div>
      </div>
    </div>
  );
}

function DatabaseAdministration() {
  const { data: dbHealth, isLoading } = useQuery<{
    totalConnections: number;
    activeQueries: number;
    databaseSize: number;
    tableStats: Array<{
      tableName: string;
      rowCount: number;
    }>;
  }>({
    queryKey: ['/api/admin/database/health'],
    refetchInterval: 60000, // Refresh every minute
  });

  if (isLoading) {
    return <div className="p-4 text-center text-gray-500">Loading database health...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Database Overview */}
      {dbHealth && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{dbHealth.totalConnections}</div>
              <p className="text-xs text-muted-foreground">Total Connections</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{dbHealth.activeQueries}</div>
              <p className="text-xs text-muted-foreground">Active Queries</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{dbHealth.databaseSize.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">Total Records</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-600">Healthy</div>
              <p className="text-xs text-muted-foreground">Database Status</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Table Statistics */}
      {dbHealth?.tableStats && (
        <Card>
          <CardHeader>
            <CardTitle>Table Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b">
                <div className="grid grid-cols-3 gap-4 text-sm font-medium text-gray-700">
                  <span>Table Name</span>
                  <span>Row Count</span>
                  <span>Status</span>
                </div>
              </div>
              <div className="divide-y">
                {dbHealth.tableStats.map((table: any) => (
                  <div key={table.tableName} className="px-4 py-3">
                    <div className="grid grid-cols-3 gap-4 items-center text-sm">
                      <code className="bg-gray-100 px-2 py-1 rounded text-xs">{table.tableName}</code>
                      <span className="font-medium">{table.rowCount.toLocaleString()}</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Database Actions (Super Admin Only) */}
      <Card>
        <CardHeader>
          <CardTitle>Database Administration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <p className="mb-4">Database administration tools for monitoring and maintenance.</p>
            <p className="text-sm">Real-time metrics and table statistics available above.</p>
            <p className="text-sm mt-2">Advanced maintenance operations can be performed through the server console.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}