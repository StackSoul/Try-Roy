import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { cn } from '@/lib/utils';
import { SessionManagementContent } from './admin-session-management';
import { 
  Users, DollarSign, FileText, TrendingUp, Search, Shield, UserCheck, UserX, Activity, 
  BarChart3, Clock, Calendar, Eye, Settings, Flag, Trash2, AlertTriangle, Check, X, 
  Lock, Globe, Zap, Bell, Database, Key, Bot, FileBarChart, Cpu, Network, Timer, 
  CheckCircle, XCircle, Home, CreditCard, MessageSquare, Archive, ToggleLeft, Server,
  ChevronDown, ChevronRight, Plus, Edit3, Save, Ban, TrendingDown, Brain, Star,
  LayoutTemplate, Lightbulb, Heart, Target, Calculator
} from 'lucide-react';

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

// Format activity type for display
const formatActivityType = (activityType: string): string => {
  return activityType
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Navigation structure
const navigationSections = [
  {
    id: 'overview',
    label: 'Overview',
    icon: Home,
    subitems: []
  },
  {
    id: 'users',
    label: 'Users',
    icon: Users,
    subitems: [
      { id: 'user-management', label: 'User Management' },
      { id: 'user-analytics', label: 'User Analytics' },
      { id: 'user-sessions', label: 'Active Sessions' }
    ]
  },
  {
    id: 'sessions',
    label: 'Session Management',
    icon: Activity,
    subitems: []
  },
  {
    id: 'subscriptions',
    label: 'Subscriptions',
    icon: CreditCard,
    subitems: [
      { id: 'subscription-overview', label: 'Overview' },
      { id: 'subscription-analytics', label: 'Analytics' },
      { id: 'revenue-tracking', label: 'Revenue Tracking' },
      { id: 'proration-manager', label: 'Proration Manager' }
    ]
  },
  {
    id: 'content',
    label: 'Content',
    icon: FileText,
    subitems: [
      { id: 'content-moderation', label: 'Content Moderation' },
      { id: 'flagged-content', label: 'Flagged Content' },
      { id: 'content-analytics', label: 'Analytics' }
    ]
  },
  {
    id: 'audit',
    label: 'Audit Trail',
    icon: Shield,
    subitems: [
      { id: 'audit-activity', label: 'Activity Log' },
      { id: 'audit-stats', label: 'Statistics' }
    ]
  },
  {
    id: 'announcements',
    label: 'Announcements',
    icon: Bell,
    subitems: [
      { id: 'announcement-management', label: 'Manage Announcements' },
      { id: 'announcement-history', label: 'History' }
    ]
  },
  {
    id: 'features',
    label: 'Features',
    icon: ToggleLeft,
    subitems: [
      { id: 'feature-flags', label: 'Feature Flags' },
      { id: 'feature-usage', label: 'Usage Analytics' }
    ]
  },
  {
    id: 'database',
    label: 'Database',
    icon: Database,
    subitems: [
      { id: 'database-health', label: 'Health Monitoring' },
      { id: 'database-tables', label: 'Table Statistics' }
    ]
  },
  {
    id: 'server',
    label: 'Server Monitoring',
    icon: Server,
    subitems: [
      { id: 'server-resources', label: 'Resource Usage' },
      { id: 'server-performance', label: 'Performance' },
      { id: 'server-health', label: 'Health Status' }
    ]
  },
  {
    id: 'security',
    label: 'Security',
    icon: Lock,
    subitems: [
      { id: 'login-attempts', label: 'Login Attempts' },
      { id: 'security-settings', label: 'Settings' }
    ]
  },
  {
    id: 'api',
    label: 'API Management',
    icon: Globe,
    subitems: [
      { id: 'rate-limits', label: 'Rate Limits' },
      { id: 'api-usage', label: 'Usage Statistics' }
    ]
  },
  {
    id: 'automation',
    label: 'Automation',
    icon: Bot,
    subitems: [
      { id: 'automation-rules', label: 'Rules' },
      { id: 'scheduled-tasks', label: 'Scheduled Tasks' }
    ]
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: BarChart3,
    subitems: [
      { id: 'reports', label: 'Reports Management' },
      { id: 'insights', label: 'Business Insights' }
    ]
  }
];

interface SidebarProps {
  activeSection: string;
  activeSubitem: string;
  onSectionChange: (section: string, subitem?: string) => void;
  expandedSections: string[];
  onToggleSection: (section: string) => void;
}

function Sidebar({ activeSection, activeSubitem, onSectionChange, expandedSections, onToggleSection }: SidebarProps) {
  return (
    <div className="w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 h-full overflow-y-auto">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">System Management</p>
      </div>
      
      <nav className="p-4 space-y-2">
        {navigationSections.map((section) => (
          <div key={section.id}>
            <button
              onClick={() => {
                if (section.subitems.length > 0) {
                  onToggleSection(section.id);
                } else {
                  onSectionChange(section.id);
                }
              }}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors",
                activeSection === section.id
                  ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              )}
            >
              <div className="flex items-center gap-3">
                <section.icon className="h-5 w-5" />
                <span className="font-medium">{section.label}</span>
              </div>
              {section.subitems.length > 0 && (
                expandedSections.includes(section.id) ? 
                  <ChevronDown className="h-4 w-4" /> : 
                  <ChevronRight className="h-4 w-4" />
              )}
            </button>
            
            {section.subitems.length > 0 && expandedSections.includes(section.id) && (
              <div className="ml-8 mt-2 space-y-1">
                {section.subitems.map((subitem) => (
                  <button
                    key={subitem.id}
                    onClick={() => onSectionChange(section.id, subitem.id)}
                    className={cn(
                      "w-full text-left px-3 py-2 rounded-md text-sm transition-colors",
                      activeSubitem === subitem.id
                        ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    )}
                  >
                    {subitem.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>
    </div>
  );
}

export default function AdminDashboardSidebar() {
  const [activeSection, setActiveSection] = useState('overview');
  const [activeSubitem, setActiveSubitem] = useState('');
  const [expandedSections, setExpandedSections] = useState<string[]>([]);

  // State for various features
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState<any>(null);

  const handleSectionChange = (section: string, subitem?: string) => {
    setActiveSection(section);
    setActiveSubitem(subitem || '');
  };

  const handleToggleSection = (section: string) => {
    setExpandedSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  // Data fetching
  const { data: adminStats } = useQuery<any>({
    queryKey: ['/api/admin/stats'],
    refetchInterval: 30000,
  });

  const { data: analytics } = useQuery<any>({
    queryKey: ['/api/admin/users/analytics'],
    refetchInterval: 30000,
  });

  const { data: usersData, isLoading: usersLoading } = useQuery<any>({
    queryKey: ['/api/admin/users/search', searchTerm, roleFilter],
    queryFn: () => apiRequest(`/api/admin/users/search?search=${encodeURIComponent(searchTerm)}&role=${roleFilter === 'all' ? '' : roleFilter}&limit=50&offset=0`),
    refetchInterval: 30000,
  });

  const { data: subscriptions, isLoading: subscriptionsLoading } = useQuery<any>({
    queryKey: ['/api/admin/subscriptions'],
    refetchInterval: 30000,
  });

  const { data: subscriptionAnalytics } = useQuery<any>({
    queryKey: ['/api/admin/subscriptions/analytics'],
    refetchInterval: 30000,
  });

  const { data: usageAnalytics } = useQuery<any>({
    queryKey: ['/api/admin/usage/analytics'],
    refetchInterval: 30000,
  });

  const { data: contentData } = useQuery<any>({
    queryKey: ['/api/admin/content'],
    refetchInterval: 30000,
  });

  const { data: flaggedContent } = useQuery<any>({
    queryKey: ['/api/admin/content/flags'],
    refetchInterval: 30000,
  });

  const { data: auditData } = useQuery<any>({
    queryKey: ['/api/admin/audit/activity'],
    refetchInterval: 30000,
  });

  const { data: auditStats } = useQuery<any>({
    queryKey: ['/api/admin/audit/stats'],
    refetchInterval: 30000,
  });

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':
        return <OverviewContent adminStats={adminStats} analytics={analytics} />;
      
      case 'users':
        switch (activeSubitem) {
          case 'user-analytics':
            return <UserAnalyticsContent analytics={analytics} />;
          case 'user-sessions':
            return <UserSessionsContent />;
          default:
            return <UserManagementContent 
              usersData={usersData} 
              usersLoading={usersLoading}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              roleFilter={roleFilter}
              setRoleFilter={setRoleFilter}
              selectedUser={selectedUser}
              setSelectedUser={setSelectedUser}
            />;
        }
      
      case 'sessions':
        return <SessionManagementContent />;
      
      case 'subscriptions':
        switch (activeSubitem) {
          case 'subscription-analytics':
            return <SubscriptionAnalyticsContent subscriptionAnalytics={subscriptionAnalytics} />;
          case 'revenue-tracking':
            return <RevenueTrackingContent subscriptionAnalytics={subscriptionAnalytics} />;
          case 'proration-manager':
            return <ProrationManagerContent />;
          default:
            return <SubscriptionOverviewContent 
              subscriptions={subscriptions} 
              subscriptionsLoading={subscriptionsLoading}
              subscriptionAnalytics={subscriptionAnalytics}
            />;
        }
      
      case 'content':
        switch (activeSubitem) {
          case 'flagged-content':
            return <FlaggedContentContent flaggedContent={flaggedContent} />;
          case 'content-analytics':
            return <ContentAnalyticsContent contentData={contentData} />;
          default:
            return <ContentModerationContent contentData={contentData} />;
        }
      
      case 'audit':
        switch (activeSubitem) {
          case 'audit-stats':
            return <AuditStatsContent auditStats={auditStats} />;
          default:
            return <AuditActivityContent auditData={auditData} auditStats={auditStats} />;
        }
      
      case 'announcements':
        switch (activeSubitem) {
          case 'announcement-history':
            return <AnnouncementHistoryContent />;
          default:
            return <AnnouncementManagementContent />;
        }
      
      case 'features':
        switch (activeSubitem) {
          case 'feature-usage':
            return <FeatureUsageContent />;
          default:
            return <FeatureFlagsContent />;
        }
      
      case 'database':
        switch (activeSubitem) {
          case 'database-maintenance':
            return <DatabaseMaintenanceContent />;
          default:
            return <DatabaseOverviewContent />;
        }
      
      case 'server':
        switch (activeSubitem) {
          case 'server-performance':
            return <ServerPerformanceContent />;
          case 'server-health':
            return <ServerHealthContent />;
          default:
            return <ServerResourcesContent />;
        }
      
      case 'security':
        switch (activeSubitem) {
          case 'security-settings':
            return <SecuritySettingsContent />;
          default:
            return <SecurityMonitoringContent />;
        }
      
      case 'api':
        switch (activeSubitem) {
          case 'api-keys':
            return <APIKeysContent />;
          case 'rate-limiting':
            return <RateLimitingContent />;
          default:
            return <APIOverviewContent />;
        }
      
      case 'automation':
        switch (activeSubitem) {
          case 'scheduled-tasks':
            return <ScheduledTasksContent />;
          case 'workflows':
            return <WorkflowsContent />;
          default:
            return <AutomationOverviewContent />;
        }
      
      case 'analytics':
        switch (activeSubitem) {
          case 'reports':
            return <ReportsContent />;
          case 'insights':
            return <InsightsContent />;
          default:
            return <AdvancedAnalyticsContent />;
        }
      
      default:
        return <OverviewContent adminStats={adminStats} analytics={analytics} />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar 
        activeSection={activeSection}
        activeSubitem={activeSubitem}
        onSectionChange={handleSectionChange}
        expandedSections={expandedSections}
        onToggleSection={handleToggleSection}
      />
      
      <div className="flex-1 overflow-hidden">
        <div className="h-full overflow-y-auto">
          <div className="p-6">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {navigationSections.find(s => s.id === activeSection)?.label}
              </h1>
              {activeSubitem && (
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {navigationSections.find(s => s.id === activeSection)?.subitems.find(sub => sub.id === activeSubitem)?.label}
                </p>
              )}
            </div>
            
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  );
}

// Content Components
function OverviewContent({ adminStats, analytics }: any) {
  return (
    <div className="space-y-6">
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
              {analytics.topActivityTypes.map((activity: any, index: number) => (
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
    </div>
  );
}

function UserManagementContent({ usersData, usersLoading, searchTerm, setSearchTerm, roleFilter, setRoleFilter, selectedUser, setSelectedUser }: any) {
  const queryClient = useQueryClient();

  const handleRoleUpdate = useMutation({
    mutationFn: ({ userId, role }: { userId: number; role: string }) => 
      apiRequest(`/api/admin/users/${userId}/role`, { method: 'POST', body: JSON.stringify({ role }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users/search'] });
    }
  });

  const handleStatusUpdate = useMutation({
    mutationFn: ({ userId, action }: { userId: number; action: string }) => 
      apiRequest(`/api/admin/users/${userId}/status`, { method: 'POST', body: JSON.stringify({ action }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users/search'] });
    }
  });

  return (
    <div className="space-y-6">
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
                usersData.users.map((user: any) => (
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
                          onValueChange={(role) => handleRoleUpdate.mutate({ userId: user.id, role })}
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
                          onClick={() => handleStatusUpdate.mutate({ 
                            userId: user.id, 
                            action: user.isActive ? 'suspend' : 'activate' 
                          })}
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
    </div>
  );
}

function UserAnalyticsContent({ analytics }: any) {
  return (
    <div className="space-y-6">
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
    </div>
  );
}

function UserSessionsContent() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Active User Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p>User session monitoring</p>
            <p className="text-sm mt-2">Track active user sessions and login patterns</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SubscriptionOverviewContent({ subscriptions, subscriptionsLoading, subscriptionAnalytics }: any) {
  return (
    <div className="space-y-6">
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
                {subscriptions?.map((subscription: any) => (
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
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            console.log('View subscription details:', subscription.id);
                          }}
                        >
                          <Eye className="w-3 h-3 mr-1" />
                          View Details
                        </Button>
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
    </div>
  );
}

function SubscriptionAnalyticsContent({ subscriptionAnalytics }: any) {
  return (
    <div className="space-y-6">
      {/* Subscription Plans Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Subscriptions by Plan</CardTitle>
          </CardHeader>
          <CardContent>
            {subscriptionAnalytics?.subscriptionsByPlan?.map((plan: any, index: number) => (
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
            {subscriptionAnalytics?.recentSubscriptions?.slice(0, 5).map((sub: any, index: number) => (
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
    </div>
  );
}

function RevenueTrackingContent({ subscriptionAnalytics }: any) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Monthly Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              ${subscriptionAnalytics?.monthlyRevenue?.toFixed(2) || '0.00'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Growth Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {(subscriptionAnalytics?.revenueGrowth ?? 0) > 0 ? '+' : ''}{subscriptionAnalytics?.revenueGrowth?.toFixed(1) ?? '0.0'}%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              ARPU
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">
              ${subscriptionAnalytics?.avgRevenuePerUser?.toFixed(2) || '0.00'}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ContentModerationContent({ contentData }: any) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Content Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{contentData?.length || 0}</div>
              <p className="text-xs text-muted-foreground">Total Content Items</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">Flagged Items</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">0</div>
              <p className="text-xs text-muted-foreground">Pending Review</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function FlaggedContentContent({ flaggedContent }: any) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flag className="w-5 h-5" />
            Flagged Content Queue
          </CardTitle>
        </CardHeader>
        <CardContent>
          {flaggedContent?.length ? (
            <div className="space-y-4">
              {flaggedContent.map((item: any) => (
                <div key={item.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium">{item.title}</h4>
                      <p className="text-sm text-gray-500">{item.reason}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button size="sm" variant="destructive">
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Flag className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No flagged content</p>
              <p className="text-sm mt-2">All content is currently approved</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ContentAnalyticsContent({ contentData }: any) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Total Content
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {contentData?.length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              This Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {contentData?.filter((item: any) => {
                const itemDate = new Date(item.createdAt);
                const now = new Date();
                return itemDate.getMonth() === now.getMonth() && itemDate.getFullYear() === now.getFullYear();
              }).length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Active Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">
              {contentData?.length || 0}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AuditActivityContent({ auditData, auditStats }: any) {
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
                {auditStats.topActionTypes?.[0]?.actionType || 'None'}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Audit Trail */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Activity Log
          </CardTitle>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>
    </div>
  );
}

function AuditStatsContent({ auditStats }: any) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Total Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {auditStats?.totalActions || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {auditStats?.actionsToday || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">
              {auditStats?.actionsThisWeek || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Active Admins
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">
              {auditStats?.activeAdmins || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Action Types */}
      {auditStats?.topActionTypes && (
        <Card>
          <CardHeader>
            <CardTitle>Top Action Types</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {auditStats.topActionTypes.map((action: any, index: number) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="font-medium">{formatActivityType(action.actionType)}</span>
                  <Badge variant="outline">{action.count} times</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Announcement Management Component
function AnnouncementManagementContent() {
  const queryClient = useQueryClient();
  const [createMode, setCreateMode] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetAudience, setTargetAudience] = useState('all');
  const [isActive, setIsActive] = useState(true);

  // Fetch announcements
  const { data: announcements, isLoading } = useQuery<Array<{
    id: number;
    title: string;
    content: string;
    targetAudience: string;
    isActive: boolean;
    createdByName: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>>({
    queryKey: ['/api/admin/announcements'],
    refetchInterval: 30000,
  });

  // Get announcement statistics
  const { data: announcementStats } = useQuery<{
    totalAnnouncements: number;
    activeAnnouncements: number;
    recentEngagement: number;
  }>({
    queryKey: ['/api/admin/announcements/stats'],
    refetchInterval: 60000,
  });

  // Create announcement mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/admin/announcements', { 
      method: 'POST', 
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      setCreateMode(false);
      setTitle('');
      setContent('');
      setTargetAudience('all');
      setIsActive(true);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/announcements'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/announcements/stats'] });
    }
  });

  // Update announcement mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: any) => apiRequest(`/api/admin/announcements/${id}`, { 
      method: 'PATCH', 
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      setEditingAnnouncement(null);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/announcements'] });
    }
  });

  // Delete announcement mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/admin/announcements/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/announcements'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/announcements/stats'] });
    }
  });

  const handleCreateAnnouncement = () => {
    if (title.trim() && content.trim()) {
      createMutation.mutate({
        title: title.trim(),
        content: content.trim(),
        targetAudience,
        isActive
      });
    }
  };

  const handleToggleAnnouncement = (announcement: any) => {
    updateMutation.mutate({
      id: announcement.id,
      isActive: !announcement.isActive
    });
  };

  const handleEditAnnouncement = (announcement: any) => {
    setEditingAnnouncement(announcement);
    setTitle(announcement.title);
    setContent(announcement.content);
    setTargetAudience(announcement.targetAudience);
    setIsActive(announcement.isActive);
  };

  const handleUpdateAnnouncement = () => {
    if (editingAnnouncement && title.trim() && content.trim()) {
      updateMutation.mutate({
        id: editingAnnouncement.id,
        title: title.trim(),
        content: content.trim(),
        targetAudience,
        isActive
      });
    }
  };

  const handleDeleteAnnouncement = (announcementId: number) => {
    if (confirm('Are you sure you want to delete this announcement?')) {
      deleteMutation.mutate(announcementId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Announcement Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{announcementStats?.totalAnnouncements || 0}</div>
            <p className="text-xs text-muted-foreground">Total Announcements</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">
              {announcementStats?.activeAnnouncements || 0}
            </div>
            <p className="text-xs text-muted-foreground">Active Announcements</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">
              {announcements?.filter(a => a.targetAudience === 'premium').length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Premium Only</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">
              {announcements?.filter(a => a.createdAt && new Date(a.createdAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">This Week</p>
          </CardContent>
        </Card>
      </div>

      {/* Announcement Management */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              System Announcements
            </CardTitle>
            <Button 
              onClick={() => setCreateMode(true)}
              className="flex items-center gap-2"
              disabled={createMode || editingAnnouncement}
            >
              <Plus className="w-4 h-4" />
              Create Announcement
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Create/Edit Form */}
          {(createMode || editingAnnouncement) && (
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mb-6">
              <h3 className="font-semibold mb-4">
                {createMode ? 'Create New Announcement' : 'Edit Announcement'}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    placeholder="Announcement title..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Content</label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    placeholder="Announcement content..."
                    rows={4}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Target Audience</label>
                  <select
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  >
                    <option value="all">All Users</option>
                    <option value="free">Free Users Only</option>
                    <option value="premium">Premium Users Only</option>
                    <option value="enterprise">Enterprise Users Only</option>
                  </select>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="active"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="active" className="text-sm font-medium">
                    Activate this announcement immediately
                  </label>
                </div>
                <div className="flex space-x-2">
                  <Button 
                    onClick={createMode ? handleCreateAnnouncement : handleUpdateAnnouncement}
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {createMode ? 'Create' : 'Update'}
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => {
                      setCreateMode(false);
                      setEditingAnnouncement(null);
                      setTitle('');
                      setContent('');
                      setTargetAudience('all');
                      setIsActive(true);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Announcements List */}
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading announcements...</div>
          ) : announcements && announcements.length > 0 ? (
            <div className="space-y-3">
              {announcements.map((announcement) => (
                <div 
                  key={announcement.id} 
                  className="p-4 border rounded-lg dark:border-gray-700"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-semibold">{announcement.title}</h4>
                        <Badge variant={announcement.isActive ? 'default' : 'secondary'}>
                          {announcement.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          {announcement.targetAudience}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {announcement.content}
                      </p>
                      <div className="text-xs text-gray-500">
                        Created: {new Date(announcement.createdAt).toLocaleDateString()} by {announcement.createdByName || 'System'}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleAnnouncement(announcement)}
                        disabled={updateMutation.isPending}
                        className={`flex items-center gap-2 ${
                          announcement.isActive ? 'text-red-600' : 'text-green-600'
                        }`}
                      >
                        {announcement.isActive ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                        {announcement.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditAnnouncement(announcement)}
                        disabled={createMode || editingAnnouncement}
                        className="flex items-center gap-2"
                      >
                        <Edit3 className="w-4 h-4" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteAnnouncement(announcement.id)}
                        disabled={deleteMutation.isPending}
                        className="flex items-center gap-2 text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Bell className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No announcements found</p>
              <p className="text-sm mt-2">Create your first announcement to communicate with users</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Announcement History & Analytics Component
function AnnouncementHistoryContent() {
  const { data: announcementHistory, isLoading } = useQuery<Array<{
    id: number;
    title: string;
    content: string;
    targetAudience: string;
    isActive: boolean;
    createdByName: string | null;
    createdAt: Date;
    viewCount?: number;
    engagementRate?: number;
  }>>({
    queryKey: ['/api/admin/announcements/history'],
    refetchInterval: 60000,
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Announcement History & Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading announcement history...</div>
          ) : announcementHistory && announcementHistory.length > 0 ? (
            <div className="space-y-4">
              {announcementHistory.map((announcement) => (
                <div key={announcement.id} className="p-4 border rounded-lg dark:border-gray-700">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-semibold mb-1">{announcement.title}</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {announcement.content.substring(0, 100)}...
                      </p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span>Created: {new Date(announcement.createdAt).toLocaleDateString()}</span>
                        <span>Target: {announcement.targetAudience}</span>
                        <span>Status: {announcement.isActive ? 'Active' : 'Inactive'}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">{announcement.viewCount || 0} views</div>
                      <div className="text-xs text-gray-500">
                        {announcement.engagementRate || 0}% engagement
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No announcement history available</p>
              <p className="text-sm mt-2">Analytics will appear here once announcements are created</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Feature Flags Management Component
function FeatureFlagsContent() {
  const queryClient = useQueryClient();
  const [createMode, setCreateMode] = useState(false);
  const [editingFlag, setEditingFlag] = useState<any>(null);
  const [flagName, setFlagName] = useState('');
  const [description, setDescription] = useState('');
  const [newFlagEnabled, setNewFlagEnabled] = useState(false);

  // Fetch feature flags
  const { data: featureFlags, isLoading, refetch } = useQuery<Array<{
    id: number;
    flagName: string;
    isEnabled: boolean;
    description: string | null;
    createdByName: string | null;
    updatedAt: Date;
  }>>({
    queryKey: ['/api/admin/feature-flags'],
    refetchInterval: 30000,
  });

  // Create feature flag mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/admin/feature-flags', { 
      method: 'POST', 
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      setCreateMode(false);
      setFlagName('');
      setDescription('');
      setNewFlagEnabled(false);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/feature-flags'] });
    }
  });

  // Update feature flag mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: any) => apiRequest(`/api/admin/feature-flags/${id}`, { 
      method: 'PATCH', 
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      setEditingFlag(null);
      queryClient.invalidateQueries({ queryKey: ['/api/admin/feature-flags'] });
    }
  });

  // Delete feature flag mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/admin/feature-flags/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/feature-flags'] });
    }
  });

  const handleCreateFlag = () => {
    if (flagName.trim()) {
      createMutation.mutate({
        flagName: flagName.trim(),
        description: description.trim() || null,
        isEnabled: newFlagEnabled
      });
    }
  };

  const handleToggleFlag = (flag: any) => {
    updateMutation.mutate({
      id: flag.id,
      isEnabled: !flag.isEnabled
    });
  };

  const handleEditFlag = (flag: any) => {
    setEditingFlag(flag);
    setFlagName(flag.flagName);
    setDescription(flag.description || '');
    setNewFlagEnabled(flag.isEnabled);
  };

  const handleUpdateFlag = () => {
    if (editingFlag && flagName.trim()) {
      updateMutation.mutate({
        id: editingFlag.id,
        flagName: flagName.trim(),
        description: description.trim() || null,
        isEnabled: newFlagEnabled
      });
    }
  };

  const handleDeleteFlag = (flagId: number) => {
    if (confirm('Are you sure you want to delete this feature flag?')) {
      deleteMutation.mutate(flagId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Feature Flags Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{featureFlags?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Total Feature Flags</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">
              {featureFlags?.filter(f => f.isEnabled).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Enabled Features</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">
              {featureFlags?.filter(f => !f.isEnabled).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Disabled Features</p>
          </CardContent>
        </Card>
      </div>

      {/* Feature Flags Management */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <ToggleLeft className="w-5 h-5" />
              Feature Flags Management
            </CardTitle>
            <Button 
              onClick={() => setCreateMode(true)}
              className="flex items-center gap-2"
              disabled={createMode || editingFlag}
            >
              <Plus className="w-4 h-4" />
              Create Flag
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Create/Edit Form */}
          {(createMode || editingFlag) && (
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mb-6">
              <h3 className="font-semibold mb-4">
                {createMode ? 'Create New Feature Flag' : 'Edit Feature Flag'}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Flag Name</label>
                  <input
                    type="text"
                    value={flagName}
                    onChange={(e) => setFlagName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    placeholder="e.g., new_feature_enabled"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    placeholder="Feature description..."
                    rows={2}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="enabled"
                    checked={newFlagEnabled}
                    onChange={(e) => setNewFlagEnabled(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="enabled" className="text-sm font-medium">
                    Enable this feature flag
                  </label>
                </div>
                <div className="flex space-x-2">
                  <Button 
                    onClick={createMode ? handleCreateFlag : handleUpdateFlag}
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {createMode ? 'Create' : 'Update'}
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => {
                      setCreateMode(false);
                      setEditingFlag(null);
                      setFlagName('');
                      setDescription('');
                      setNewFlagEnabled(false);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Feature Flags List */}
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading feature flags...</div>
          ) : featureFlags && featureFlags.length > 0 ? (
            <div className="space-y-3">
              {featureFlags.map((flag) => (
                <div 
                  key={flag.id} 
                  className="flex items-center justify-between p-4 border rounded-lg dark:border-gray-700"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h4 className="font-semibold">{flag.flagName}</h4>
                      <Badge variant={flag.isEnabled ? 'default' : 'secondary'}>
                        {flag.isEnabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </div>
                    {flag.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {flag.description}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      Last updated: {new Date(flag.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleFlag(flag)}
                      disabled={updateMutation.isPending}
                      className={`flex items-center gap-2 ${
                        flag.isEnabled ? 'text-red-600' : 'text-green-600'
                      }`}
                    >
                      {flag.isEnabled ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                      {flag.isEnabled ? 'Disable' : 'Enable'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditFlag(flag)}
                      disabled={createMode || editingFlag}
                      className="flex items-center gap-2"
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteFlag(flag.id)}
                      disabled={deleteMutation.isPending}
                      className="flex items-center gap-2 text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <ToggleLeft className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No feature flags found</p>
              <p className="text-sm mt-2">Create your first feature flag to get started</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Feature Usage Analytics Component
function FeatureUsageContent() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Feature Usage Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p>Feature usage analytics and adoption rates</p>
            <p className="text-sm mt-2">Track which features are most popular with users</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Database Overview Component
function DatabaseOverviewContent() {
  const { data: dbHealth, isLoading: loadingHealth } = useQuery<{
    status: string;
    connectionPool: {
      total: number;
      active: number;
      idle: number;
    };
    uptime: number;
    lastBackup: Date | null;
  }>({
    queryKey: ['/api/admin/database/health'],
    refetchInterval: 30000,
  });

  const { data: dbStats } = useQuery<{
    totalTables: number;
    totalRecords: number;
    databaseSize: string;
    slowQueries: number;
  }>({
    queryKey: ['/api/admin/database/stats'],
    refetchInterval: 60000,
  });

  const { data: tableStats } = useQuery<Array<{
    tableName: string;
    recordCount: number;
    sizeBytes: number;
    lastUpdated: Date;
  }>>({
    queryKey: ['/api/admin/database/tables'],
    refetchInterval: 300000, // 5 minutes
  });

  return (
    <div className="space-y-6">
      {/* Database Health Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${
                dbHealth?.status === 'healthy' ? 'bg-green-500' : 'bg-red-500'
              }`} />
              <div className="text-2xl font-bold">
                {dbHealth?.status === 'healthy' ? 'Healthy' : 'Issues'}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Database Status</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{dbStats?.totalTables || 0}</div>
            <p className="text-xs text-muted-foreground">Total Tables</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{dbStats?.totalRecords?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground">Total Records</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{dbStats?.databaseSize || 'N/A'}</div>
            <p className="text-xs text-muted-foreground">Database Size</p>
          </CardContent>
        </Card>
      </div>

      {/* Connection Pool Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Connection Pool Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingHealth ? (
            <div className="text-center py-8 text-gray-500">Loading connection data...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 border rounded-lg dark:border-gray-700">
                <div className="font-medium">Total Connections</div>
                <div className="text-2xl font-bold">{dbHealth?.connectionPool?.total || 0}</div>
                <div className="text-sm text-gray-500">Maximum pool size</div>
              </div>
              <div className="p-4 border rounded-lg dark:border-gray-700">
                <div className="font-medium">Active Connections</div>
                <div className="text-2xl font-bold text-green-600">
                  {dbHealth?.connectionPool?.active || 0}
                </div>
                <div className="text-sm text-gray-500">Currently in use</div>
              </div>
              <div className="p-4 border rounded-lg dark:border-gray-700">
                <div className="font-medium">Idle Connections</div>
                <div className="text-2xl font-bold text-blue-600">
                  {dbHealth?.connectionPool?.idle || 0}
                </div>
                <div className="text-sm text-gray-500">Available for use</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Table Statistics
          </CardTitle>
        </CardHeader>
        <CardContent>
          {tableStats && tableStats.length > 0 ? (
            <div className="space-y-3">
              {tableStats.slice(0, 10).map((table) => (
                <div key={table.tableName} className="flex items-center justify-between p-3 border rounded-lg dark:border-gray-700">
                  <div>
                    <div className="font-medium">{table.tableName}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Last updated: {new Date(table.lastUpdated).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{table.recordCount.toLocaleString()} records</div>
                    <div className="text-sm text-gray-500">
                      {(table.sizeBytes / 1024 / 1024).toFixed(2)} MB
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Database className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No table statistics available</p>
              <p className="text-sm mt-2">Database statistics will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg dark:border-gray-700">
              <div className="font-medium">Database Uptime</div>
              <div className="text-2xl font-bold">
                {dbHealth?.uptime ? `${Math.floor(dbHealth.uptime / 3600)}h` : 'N/A'}
              </div>
              <div className="text-sm text-gray-500">Hours since restart</div>
            </div>
            <div className="p-4 border rounded-lg dark:border-gray-700">
              <div className="font-medium">Slow Queries</div>
              <div className={`text-2xl font-bold ${
                (dbStats?.slowQueries || 0) > 10 ? 'text-red-600' : 'text-green-600'
              }`}>
                {dbStats?.slowQueries || 0}
              </div>
              <div className="text-sm text-gray-500">Last 24 hours</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Database Maintenance Component
function DatabaseMaintenanceContent() {
  const queryClient = useQueryClient();

  const { data: backupStatus } = useQuery<{
    lastBackup: Date | null;
    backupSize: string;
    nextScheduled: Date | null;
    backupCount: number;
  }>({
    queryKey: ['/api/admin/database/backup-status'],
    refetchInterval: 300000, // 5 minutes
  });

  const { data: maintenanceStatus } = useQuery<{
    isMaintenanceMode: boolean;
    lastMaintenance: Date | null;
    nextMaintenance: Date | null;
  }>({
    queryKey: ['/api/admin/database/maintenance-status'],
    refetchInterval: 60000,
  });

  // Backup mutation
  const backupMutation = useMutation({
    mutationFn: () => apiRequest('/api/admin/database/backup', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/database/backup-status'] });
    }
  });

  // Maintenance mode mutation
  const maintenanceMutation = useMutation({
    mutationFn: (enabled: boolean) => apiRequest('/api/admin/database/maintenance-mode', { 
      method: 'POST',
      body: JSON.stringify({ enabled }),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/database/maintenance-status'] });
    }
  });

  // Optimize mutation
  const optimizeMutation = useMutation({
    mutationFn: () => apiRequest('/api/admin/database/optimize', { method: 'POST' }),
  });

  const handleBackup = () => {
    if (confirm('Start database backup? This may take several minutes.')) {
      backupMutation.mutate();
    }
  };

  const handleMaintenanceMode = (enabled: boolean) => {
    if (confirm(`${enabled ? 'Enable' : 'Disable'} maintenance mode? This will affect all users.`)) {
      maintenanceMutation.mutate(enabled);
    }
  };

  const handleOptimize = () => {
    if (confirm('Optimize database tables? This may temporarily slow down the system.')) {
      optimizeMutation.mutate();
    }
  };

  return (
    <div className="space-y-6">
      {/* Maintenance Mode Control */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            System Maintenance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg dark:border-gray-700">
              <div>
                <div className="font-medium">Maintenance Mode</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Temporarily disable user access for system maintenance
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Badge variant={maintenanceStatus?.isMaintenanceMode ? 'destructive' : 'default'}>
                  {maintenanceStatus?.isMaintenanceMode ? 'Active' : 'Inactive'}
                </Badge>
                <Button
                  variant={maintenanceStatus?.isMaintenanceMode ? 'destructive' : 'default'}
                  onClick={() => handleMaintenanceMode(!maintenanceStatus?.isMaintenanceMode)}
                  disabled={maintenanceMutation.isPending}
                >
                  {maintenanceStatus?.isMaintenanceMode ? 'Disable' : 'Enable'}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Backup Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            Database Backups
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg dark:border-gray-700">
                <div className="font-medium">Last Backup</div>
                <div className="text-lg font-bold">
                  {backupStatus?.lastBackup 
                    ? new Date(backupStatus.lastBackup).toLocaleDateString()
                    : 'Never'
                  }
                </div>
                <div className="text-sm text-gray-500">
                  {backupStatus?.backupSize || 'N/A'} size
                </div>
              </div>
              <div className="p-4 border rounded-lg dark:border-gray-700">
                <div className="font-medium">Total Backups</div>
                <div className="text-lg font-bold">{backupStatus?.backupCount || 0}</div>
                <div className="text-sm text-gray-500">
                  Next: {backupStatus?.nextScheduled 
                    ? new Date(backupStatus.nextScheduled).toLocaleDateString()
                    : 'Not scheduled'
                  }
                </div>
              </div>
            </div>
            
            <Button
              onClick={handleBackup}
              disabled={backupMutation.isPending}
              className="flex items-center gap-2"
            >
              <Database className="w-4 h-4" />
              {backupMutation.isPending ? 'Creating Backup...' : 'Create Backup Now'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Database Optimization */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            Database Optimization
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 border rounded-lg dark:border-gray-700">
              <div className="font-medium mb-2">Optimize Database Tables</div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Reorganize table data and rebuild indexes to improve performance. 
                This operation may take several minutes and temporarily slow down the system.
              </div>
              <Button
                onClick={handleOptimize}
                disabled={optimizeMutation.isPending}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Zap className="w-4 h-4" />
                {optimizeMutation.isPending ? 'Optimizing...' : 'Optimize Tables'}
              </Button>
            </div>
            
            <div className="p-4 border rounded-lg dark:border-gray-700">
              <div className="font-medium mb-2">Last Maintenance</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {maintenanceStatus?.lastMaintenance
                  ? `Performed on ${new Date(maintenanceStatus.lastMaintenance).toLocaleDateString()}`
                  : 'No maintenance records found'
                }
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Security Monitoring Component
function SecurityMonitoringContent() {
  const queryClient = useQueryClient();
  const [selectedIp, setSelectedIp] = useState<string>('');

  // Fetch security data
  const { data: loginAttempts, isLoading: loadingAttempts } = useQuery<Array<{
    id: number;
    email: string;
    ipAddress: string;
    userAgent: string;
    success: boolean;
    attemptedAt: Date;
    location?: string;
  }>>({
    queryKey: ['/api/admin/security/login-attempts'],
    refetchInterval: 30000,
  });

  const { data: securityStats } = useQuery<{
    totalAttempts: number;
    failedAttempts: number;
    suspiciousIps: number;
    blockedIps: number;
    successRate: number;
  }>({
    queryKey: ['/api/admin/security/stats'],
    refetchInterval: 60000,
  });

  const { data: securitySettings } = useQuery<{
    maxLoginAttempts: number;
    lockoutDuration: number;
    sessionTimeout: number;
    requireTwoFactor: boolean;
  }>({
    queryKey: ['/api/admin/security/settings'],
    refetchInterval: 300000, // 5 minutes
  });

  // Block IP mutation
  const blockIpMutation = useMutation({
    mutationFn: (ipAddress: string) => apiRequest('/api/admin/security/block-ip', { 
      method: 'POST', 
      body: JSON.stringify({ ipAddress }),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/security/login-attempts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/security/stats'] });
      setSelectedIp('');
    }
  });

  const handleBlockIp = (ipAddress: string) => {
    if (confirm(`Are you sure you want to block IP address ${ipAddress}?`)) {
      blockIpMutation.mutate(ipAddress);
    }
  };

  // Group failed attempts by IP
  const failedAttemptsByIp = loginAttempts?.reduce((acc, attempt) => {
    if (!attempt.success) {
      acc[attempt.ipAddress] = (acc[attempt.ipAddress] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>) || {};

  const suspiciousIps = Object.entries(failedAttemptsByIp)
    .filter(([_, count]) => count >= 3)
    .sort(([,a], [,b]) => b - a);

  return (
    <div className="space-y-6">
      {/* Security Overview */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{securityStats?.totalAttempts || 0}</div>
            <p className="text-xs text-muted-foreground">Total Login Attempts</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">
              {securityStats?.failedAttempts || 0}
            </div>
            <p className="text-xs text-muted-foreground">Failed Attempts</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-orange-600">
              {securityStats?.suspiciousIps || suspiciousIps.length}
            </div>
            <p className="text-xs text-muted-foreground">Suspicious IPs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-gray-600">
              {securityStats?.blockedIps || 0}
            </div>
            <p className="text-xs text-muted-foreground">Blocked IPs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">
              {securityStats?.successRate || 0}%
            </div>
            <p className="text-xs text-muted-foreground">Success Rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Suspicious IPs Alert */}
      {suspiciousIps.length > 0 && (
        <Card className="border-red-200 dark:border-red-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Suspicious Activity Detected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {suspiciousIps.slice(0, 5).map(([ip, count]) => (
                <div key={ip} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <div>
                    <span className="font-medium">{ip}</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400 ml-2">
                      {count} failed attempts
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBlockIp(ip)}
                    disabled={blockIpMutation.isPending}
                    className="text-red-600"
                  >
                    <Ban className="w-4 h-4 mr-1" />
                    Block IP
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Login Attempts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Recent Login Attempts
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingAttempts ? (
            <div className="text-center py-8 text-gray-500">Loading security data...</div>
          ) : loginAttempts && loginAttempts.length > 0 ? (
            <div className="space-y-3">
              {loginAttempts.slice(0, 20).map((attempt) => (
                <div 
                  key={attempt.id} 
                  className={`flex items-center justify-between p-3 rounded-lg border ${
                    attempt.success 
                      ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20' 
                      : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${
                      attempt.success ? 'bg-green-500' : 'bg-red-500'
                    }`} />
                    <div>
                      <div className="font-medium">{attempt.email}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {attempt.ipAddress} • {new Date(attempt.attemptedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={attempt.success ? 'default' : 'destructive'}>
                      {attempt.success ? 'Success' : 'Failed'}
                    </Badge>
                    {!attempt.success && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleBlockIp(attempt.ipAddress)}
                        disabled={blockIpMutation.isPending}
                        className="text-red-600"
                      >
                        <Ban className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Shield className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No recent login attempts</p>
              <p className="text-sm mt-2">Security monitoring data will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Security Settings Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Current Security Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg dark:border-gray-700">
              <div className="font-medium">Max Login Attempts</div>
              <div className="text-2xl font-bold">{securitySettings?.maxLoginAttempts || 5}</div>
              <div className="text-sm text-gray-500">Before account lockout</div>
            </div>
            <div className="p-4 border rounded-lg dark:border-gray-700">
              <div className="font-medium">Lockout Duration</div>
              <div className="text-2xl font-bold">{securitySettings?.lockoutDuration || 15} min</div>
              <div className="text-sm text-gray-500">Account lockout time</div>
            </div>
            <div className="p-4 border rounded-lg dark:border-gray-700">
              <div className="font-medium">Session Timeout</div>
              <div className="text-2xl font-bold">{securitySettings?.sessionTimeout || 24} hours</div>
              <div className="text-sm text-gray-500">Automatic logout</div>
            </div>
            <div className="p-4 border rounded-lg dark:border-gray-700">
              <div className="font-medium">Two-Factor Auth</div>
              <div className={`text-2xl font-bold ${securitySettings?.requireTwoFactor ? 'text-green-600' : 'text-red-600'}`}>
                {securitySettings?.requireTwoFactor ? 'Required' : 'Optional'}
              </div>
              <div className="text-sm text-gray-500">Admin accounts</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Security Settings Management Component
function SecuritySettingsContent() {
  const queryClient = useQueryClient();
  const [maxLoginAttempts, setMaxLoginAttempts] = useState(5);
  const [lockoutDuration, setLockoutDuration] = useState(15);
  const [sessionTimeout, setSessionTimeout] = useState(24);
  const [requireTwoFactor, setRequireTwoFactor] = useState(false);

  // Fetch current settings
  const { data: securitySettings, isLoading } = useQuery<{
    maxLoginAttempts: number;
    lockoutDuration: number;
    sessionTimeout: number;
    requireTwoFactor: boolean;
  }>({
    queryKey: ['/api/admin/security/settings'],
  });

  // Update form values when settings are loaded
  useEffect(() => {
    if (securitySettings) {
      setMaxLoginAttempts(securitySettings.maxLoginAttempts);
      setLockoutDuration(securitySettings.lockoutDuration);
      setSessionTimeout(securitySettings.sessionTimeout);
      setRequireTwoFactor(securitySettings.requireTwoFactor);
    }
  }, [securitySettings]);

  // Update settings mutation
  const updateMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/admin/security/settings', { 
      method: 'POST', 
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/security/settings'] });
    }
  });

  const handleUpdateSettings = () => {
    updateMutation.mutate({
      maxLoginAttempts,
      lockoutDuration,
      sessionTimeout,
      requireTwoFactor
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Security Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading settings...</div>
          ) : (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Maximum Login Attempts
                </label>
                <input
                  type="number"
                  min="3"
                  max="10"
                  value={maxLoginAttempts}
                  onChange={(e) => setMaxLoginAttempts(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Number of failed login attempts before account lockout
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Lockout Duration (minutes)
                </label>
                <input
                  type="number"
                  min="5"
                  max="120"
                  value={lockoutDuration}
                  onChange={(e) => setLockoutDuration(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                />
                <p className="text-sm text-gray-500 mt-1">
                  How long accounts remain locked after exceeding attempts
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Session Timeout (hours)
                </label>
                <input
                  type="number"
                  min="1"
                  max="168"
                  value={sessionTimeout}
                  onChange={(e) => setSessionTimeout(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Automatic logout time for inactive sessions
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="requireTwoFactor"
                  checked={requireTwoFactor}
                  onChange={(e) => setRequireTwoFactor(e.target.checked)}
                  className="rounded"
                />
                <label htmlFor="requireTwoFactor" className="text-sm font-medium">
                  Require two-factor authentication for admin accounts
                </label>
              </div>

              <Button 
                onClick={handleUpdateSettings}
                disabled={updateMutation.isPending}
                className="flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Update Security Settings
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// API Overview Component
function APIOverviewContent() {
  const { data: apiStats, isLoading: loadingStats } = useQuery<{
    totalRequests: number;
    requestsToday: number;
    activeKeys: number;
    rateLimitedRequests: number;
    averageResponseTime: number;
    errorRate: number;
  }>({
    queryKey: ['/api/admin/api/stats'],
    refetchInterval: 30000,
  });

  const { data: recentRequests } = useQuery<Array<{
    id: number;
    method: string;
    endpoint: string;
    statusCode: number;
    responseTime: number;
    timestamp: Date;
    userAgent: string;
    ipAddress: string;
  }>>({
    queryKey: ['/api/admin/api/recent-requests'],
    refetchInterval: 10000,
  });

  const { data: allEndpoints } = useQuery<Array<{
    endpoint: string;
    method: string;
    requestCount: number;
    averageResponseTime: number;
    errorRate: number;
    lastAccessed: Date;
    category: string;
    description: string;
    isActive: boolean;
  }>>({
    queryKey: ['/api/admin/api/all-endpoints'],
    refetchInterval: 60000,
  });

  return (
    <div className="space-y-6">
      {/* API Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{apiStats?.totalRequests?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground">Total Requests</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">{apiStats?.requestsToday?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground">Requests Today</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{apiStats?.activeKeys || 0}</div>
            <p className="text-xs text-muted-foreground">Active API Keys</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-orange-600">{apiStats?.rateLimitedRequests || 0}</div>
            <p className="text-xs text-muted-foreground">Rate Limited</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{apiStats?.averageResponseTime || 0}ms</div>
            <p className="text-xs text-muted-foreground">Avg Response Time</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className={`text-2xl font-bold ${(apiStats?.errorRate || 0) > 5 ? 'text-red-600' : 'text-green-600'}`}>
              {apiStats?.errorRate?.toFixed(1) || 0}%
            </div>
            <p className="text-xs text-muted-foreground">Error Rate</p>
          </CardContent>
        </Card>
      </div>

      {/* All API Endpoints */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            All API Endpoints ({allEndpoints?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {allEndpoints && allEndpoints.length > 0 ? (
            <div className="space-y-4">
              {/* Group endpoints by category */}
              {Object.entries(
                allEndpoints.reduce((acc, endpoint) => {
                  if (!acc[endpoint.category]) {
                    acc[endpoint.category] = [];
                  }
                  acc[endpoint.category].push(endpoint);
                  return acc;
                }, {} as Record<string, typeof allEndpoints>)
              )
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([category, endpoints]) => (
                  <div key={category} className="border rounded-lg p-4 dark:border-gray-700">
                    <h3 className="font-semibold text-lg mb-3 text-blue-600 dark:text-blue-400">
                      {category} ({endpoints.length})
                    </h3>
                    <div className="space-y-2">
                      {endpoints
                        .sort((a, b) => b.requestCount - a.requestCount)
                        .map((endpoint, index) => (
                          <div key={`${endpoint.endpoint}-${endpoint.method}`} className="flex items-center justify-between p-3 border rounded-lg dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                            <div className="flex items-center space-x-3 flex-1">
                              <div className="text-sm font-bold text-gray-400">#{index + 1}</div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <Badge 
                                    variant={endpoint.method === 'GET' ? 'default' : endpoint.method === 'POST' ? 'secondary' : 'outline'}
                                    className="text-xs"
                                  >
                                    {endpoint.method}
                                  </Badge>
                                  <div className="font-medium font-mono text-sm">{endpoint.endpoint}</div>
                                  <div className={`w-2 h-2 rounded-full ${endpoint.isActive ? 'bg-green-500' : 'bg-red-500'}`} title={endpoint.isActive ? 'Active' : 'Inactive'}></div>
                                </div>
                                <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                                  {endpoint.description}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-500">
                                  {endpoint.requestCount.toLocaleString()} requests • Last accessed: {new Date(endpoint.lastAccessed).toLocaleDateString()}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-medium text-sm">{endpoint.averageResponseTime}ms</div>
                              <div className={`text-xs ${endpoint.errorRate > 5 ? 'text-red-600' : endpoint.errorRate > 2 ? 'text-yellow-600' : 'text-green-600'}`}>
                                {endpoint.errorRate.toFixed(1)}% errors
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No endpoint statistics available</p>
              <p className="text-sm mt-2">API usage data will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent API Requests */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Recent API Requests
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingStats ? (
            <div className="text-center py-8 text-gray-500">Loading API data...</div>
          ) : recentRequests && recentRequests.length > 0 ? (
            <div className="space-y-2">
              {recentRequests.slice(0, 15).map((request) => (
                <div 
                  key={request.id} 
                  className={`flex items-center justify-between p-3 rounded-lg border text-sm ${
                    request.statusCode >= 400 
                      ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20' 
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Badge variant={request.statusCode >= 400 ? 'destructive' : 'default'}>
                      {request.method}
                    </Badge>
                    <div>
                      <div className="font-mono">{request.endpoint}</div>
                      <div className="text-gray-600 dark:text-gray-400">
                        {request.ipAddress} • {new Date(request.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-medium ${request.statusCode >= 400 ? 'text-red-600' : 'text-green-600'}`}>
                      {request.statusCode}
                    </div>
                    <div className="text-gray-500">{request.responseTime}ms</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Activity className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No recent API requests</p>
              <p className="text-sm mt-2">API request logs will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// API Keys Management Component
function APIKeysContent() {
  const queryClient = useQueryClient();
  const [createMode, setCreateMode] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [permissions, setPermissions] = useState<string[]>([]);

  const { data: apiKeys } = useQuery<Array<{
    id: number;
    keyName: string;
    keyPrefix: string;
    permissions: string[];
    isActive: boolean;
    lastUsed: Date | null;
    requestCount: number;
    createdAt: Date;
  }>>({
    queryKey: ['/api/admin/api/keys'],
    refetchInterval: 60000,
  });

  // Create API key mutation
  const createMutation = useMutation({
    mutationFn: (data: { keyName: string; permissions: string[] }) => 
      apiRequest('/api/admin/api/keys', { 
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/api/keys'] });
      setCreateMode(false);
      setKeyName('');
      setPermissions([]);
    }
  });

  // Toggle API key mutation
  const toggleMutation = useMutation({
    mutationFn: (data: { id: number; isActive: boolean }) => 
      apiRequest('/api/admin/api/keys/toggle', { 
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/api/keys'] });
    }
  });

  // Delete API key mutation
  const deleteMutation = useMutation({
    mutationFn: (keyId: number) => 
      apiRequest(`/api/admin/api/keys/${keyId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/api/keys'] });
    }
  });

  const handleCreateKey = () => {
    if (keyName.trim() && permissions.length > 0) {
      createMutation.mutate({ keyName: keyName.trim(), permissions });
    }
  };

  const handleToggleKey = (id: number, isActive: boolean) => {
    toggleMutation.mutate({ id, isActive: !isActive });
  };

  const handleDeleteKey = (keyId: number) => {
    if (confirm('Are you sure you want to delete this API key? This action cannot be undone.')) {
      deleteMutation.mutate(keyId);
    }
  };

  const availablePermissions = [
    'transcription:read',
    'transcription:write', 
    'users:read',
    'users:write',
    'admin:read',
    'admin:write'
  ];

  return (
    <div className="space-y-6">
      {/* API Keys Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{apiKeys?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Total API Keys</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">
              {apiKeys?.filter(k => k.isActive).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Active Keys</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">
              {apiKeys?.filter(k => !k.isActive).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Inactive Keys</p>
          </CardContent>
        </Card>
      </div>

      {/* API Keys Management */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Key className="w-5 h-5" />
              API Keys Management
            </CardTitle>
            <Button 
              onClick={() => setCreateMode(true)}
              className="flex items-center gap-2"
              disabled={createMode}
            >
              <Plus className="w-4 h-4" />
              Create API Key
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Create Form */}
          {createMode && (
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mb-6">
              <h3 className="font-semibold mb-4">Create New API Key</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Key Name</label>
                  <input
                    type="text"
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    placeholder="e.g., Mobile App Key"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Permissions</label>
                  <div className="grid grid-cols-2 gap-2">
                    {availablePermissions.map(permission => (
                      <label key={permission} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={permissions.includes(permission)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setPermissions([...permissions, permission]);
                            } else {
                              setPermissions(permissions.filter(p => p !== permission));
                            }
                          }}
                          className="rounded"
                        />
                        <span className="text-sm font-mono">{permission}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button 
                    onClick={handleCreateKey}
                    disabled={createMutation.isPending || !keyName.trim() || permissions.length === 0}
                  >
                    Create Key
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setCreateMode(false);
                      setKeyName('');
                      setPermissions([]);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* API Keys List */}
          {apiKeys && apiKeys.length > 0 ? (
            <div className="space-y-3">
              {apiKeys.map((apiKey) => (
                <div key={apiKey.id} className="flex items-center justify-between p-4 border rounded-lg dark:border-gray-700">
                  <div>
                    <div className="font-medium">{apiKey.keyName}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 font-mono">
                      {apiKey.keyPrefix}...
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      Created: {new Date(apiKey.createdAt).toLocaleDateString()} • 
                      Last used: {apiKey.lastUsed ? new Date(apiKey.lastUsed).toLocaleDateString() : 'Never'} •
                      {apiKey.requestCount.toLocaleString()} requests
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {apiKey.permissions.map(permission => (
                        <Badge key={permission} variant="outline" className="text-xs">
                          {permission}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={apiKey.isActive ? 'default' : 'secondary'}>
                      {apiKey.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleKey(apiKey.id, apiKey.isActive)}
                      disabled={toggleMutation.isPending}
                    >
                      {apiKey.isActive ? 'Disable' : 'Enable'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteKey(apiKey.id)}
                      disabled={deleteMutation.isPending}
                      className="text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Key className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No API keys created</p>
              <p className="text-sm mt-2">Create your first API key to get started</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Rate Limiting Management Component
function RateLimitingContent() {
  const queryClient = useQueryClient();
  const [globalLimit, setGlobalLimit] = useState(1000);
  const [userLimit, setUserLimit] = useState(100);
  const [windowMinutes, setWindowMinutes] = useState(60);

  const { data: rateLimitSettings, isLoading } = useQuery<{
    globalLimit: number;
    userLimit: number;
    windowMinutes: number;
    isEnabled: boolean;
  }>({
    queryKey: ['/api/admin/api/rate-limits'],
  });

  const { data: rateLimitStats } = useQuery<{
    totalBlocked: number;
    blockedToday: number;
    topBlockedIps: Array<{ ip: string; count: number }>;
    topBlockedEndpoints: Array<{ endpoint: string; count: number }>;
  }>({
    queryKey: ['/api/admin/api/rate-limit-stats'],
    refetchInterval: 60000,
  });

  // Update rate limits mutation
  const updateMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/admin/api/rate-limits', { 
      method: 'POST', 
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/api/rate-limits'] });
    }
  });

  // Update form values when settings are loaded
  useEffect(() => {
    if (rateLimitSettings) {
      setGlobalLimit(rateLimitSettings.globalLimit);
      setUserLimit(rateLimitSettings.userLimit);
      setWindowMinutes(rateLimitSettings.windowMinutes);
    }
  }, [rateLimitSettings]);

  const handleUpdateLimits = () => {
    updateMutation.mutate({
      globalLimit,
      userLimit,
      windowMinutes,
      isEnabled: rateLimitSettings?.isEnabled || true
    });
  };

  const handleToggleRateLimiting = (enabled: boolean) => {
    updateMutation.mutate({
      globalLimit,
      userLimit,
      windowMinutes,
      isEnabled: enabled
    });
  };

  return (
    <div className="space-y-6">
      {/* Rate Limiting Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{rateLimitStats?.totalBlocked?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground">Total Blocked</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">{rateLimitStats?.blockedToday || 0}</div>
            <p className="text-xs text-muted-foreground">Blocked Today</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className={`text-2xl font-bold ${rateLimitSettings?.isEnabled ? 'text-green-600' : 'text-gray-600'}`}>
              {rateLimitSettings?.isEnabled ? 'Enabled' : 'Disabled'}
            </div>
            <p className="text-xs text-muted-foreground">Rate Limiting</p>
          </CardContent>
        </Card>
      </div>

      {/* Rate Limiting Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Rate Limiting Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading rate limit settings...</div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 border rounded-lg dark:border-gray-700">
                <div>
                  <div className="font-medium">Enable Rate Limiting</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Control API request rates across the platform
                  </div>
                </div>
                <Button
                  variant={rateLimitSettings?.isEnabled ? 'destructive' : 'default'}
                  onClick={() => handleToggleRateLimiting(!rateLimitSettings?.isEnabled)}
                  disabled={updateMutation.isPending}
                >
                  {rateLimitSettings?.isEnabled ? 'Disable' : 'Enable'}
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Global Rate Limit (requests per window)
                  </label>
                  <input
                    type="number"
                    min="100"
                    max="10000"
                    value={globalLimit}
                    onChange={(e) => setGlobalLimit(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Maximum requests across all users
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Per-User Rate Limit (requests per window)
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="1000"
                    value={userLimit}
                    onChange={(e) => setUserLimit(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Maximum requests per individual user
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Time Window (minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    value={windowMinutes}
                    onChange={(e) => setWindowMinutes(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Rate limit reset interval
                  </p>
                </div>
              </div>

              <Button 
                onClick={handleUpdateLimits}
                disabled={updateMutation.isPending}
                className="flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Update Rate Limits
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rate Limiting Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ban className="w-5 h-5" />
              Top Blocked IPs
            </CardTitle>
          </CardHeader>
          <CardContent>
            {rateLimitStats?.topBlockedIps && rateLimitStats.topBlockedIps.length > 0 ? (
              <div className="space-y-2">
                {rateLimitStats.topBlockedIps.slice(0, 10).map((item, index) => (
                  <div key={item.ip} className="flex items-center justify-between p-2 border rounded dark:border-gray-700">
                    <div className="flex items-center space-x-2">
                      <div className="text-sm font-bold text-gray-400">#{index + 1}</div>
                      <div className="font-mono text-sm">{item.ip}</div>
                    </div>
                    <div className="text-sm font-medium text-red-600">{item.count} blocked</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Ban className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm">No blocked IPs</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Top Blocked Endpoints
            </CardTitle>
          </CardHeader>
          <CardContent>
            {rateLimitStats?.topBlockedEndpoints && rateLimitStats.topBlockedEndpoints.length > 0 ? (
              <div className="space-y-2">
                {rateLimitStats.topBlockedEndpoints.slice(0, 10).map((item, index) => (
                  <div key={item.endpoint} className="flex items-center justify-between p-2 border rounded dark:border-gray-700">
                    <div className="flex items-center space-x-2">
                      <div className="text-sm font-bold text-gray-400">#{index + 1}</div>
                      <div className="font-mono text-sm">{item.endpoint}</div>
                    </div>
                    <div className="text-sm font-medium text-red-600">{item.count} blocked</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <BarChart3 className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm">No blocked endpoints</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Automation Overview Component
function AutomationOverviewContent() {
  const { data: automationStats, isLoading } = useQuery<{
    totalTasks: number;
    activeTasks: number;
    completedToday: number;
    failedTasks: number;
    activeWorkflows: number;
    totalWorkflows: number;
  }>({
    queryKey: ['/api/admin/automation/stats'],
    refetchInterval: 30000,
  });

  const { data: recentExecution } = useQuery<Array<{
    id: number;
    taskName: string;
    status: 'success' | 'failed' | 'running';
    startTime: Date;
    endTime: Date | null;
    duration: number | null;
    errorMessage: string | null;
  }>>({
    queryKey: ['/api/admin/automation/recent-executions'],
    refetchInterval: 10000,
  });

  const { data: upcomingTasks } = useQuery<Array<{
    id: number;
    name: string;
    nextRun: Date;
    frequency: string;
    isActive: boolean;
  }>>({
    queryKey: ['/api/admin/automation/upcoming-tasks'],
    refetchInterval: 60000,
  });

  return (
    <div className="space-y-6">
      {/* Automation Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{automationStats?.totalTasks || 0}</div>
            <p className="text-xs text-muted-foreground">Total Tasks</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{automationStats?.activeTasks || 0}</div>
            <p className="text-xs text-muted-foreground">Active Tasks</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">{automationStats?.completedToday || 0}</div>
            <p className="text-xs text-muted-foreground">Completed Today</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">{automationStats?.failedTasks || 0}</div>
            <p className="text-xs text-muted-foreground">Failed Tasks</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{automationStats?.activeWorkflows || 0}</div>
            <p className="text-xs text-muted-foreground">Active Workflows</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{automationStats?.totalWorkflows || 0}</div>
            <p className="text-xs text-muted-foreground">Total Workflows</p>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Tasks */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Upcoming Scheduled Tasks
          </CardTitle>
        </CardHeader>
        <CardContent>
          {upcomingTasks && upcomingTasks.length > 0 ? (
            <div className="space-y-3">
              {upcomingTasks.slice(0, 8).map((task) => (
                <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg dark:border-gray-700">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${task.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
                    <div>
                      <div className="font-medium">{task.name}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {task.frequency} • Next: {new Date(task.nextRun).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <Badge variant={task.isActive ? 'default' : 'secondary'}>
                    {task.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No upcoming tasks scheduled</p>
              <p className="text-sm mt-2">Create scheduled tasks to automate system operations</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Executions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Recent Task Executions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading execution data...</div>
          ) : recentExecution && recentExecution.length > 0 ? (
            <div className="space-y-2">
              {recentExecution.slice(0, 10).map((execution) => (
                <div 
                  key={execution.id} 
                  className={`flex items-center justify-between p-3 rounded-lg border text-sm ${
                    execution.status === 'failed' 
                      ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20' 
                      : execution.status === 'running'
                      ? 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-2 h-2 rounded-full ${
                      execution.status === 'success' ? 'bg-green-500' :
                      execution.status === 'failed' ? 'bg-red-500' : 'bg-blue-500'
                    }`} />
                    <div>
                      <div className="font-medium">{execution.taskName}</div>
                      <div className="text-gray-600 dark:text-gray-400">
                        Started: {new Date(execution.startTime).toLocaleString()}
                        {execution.duration && ` • Duration: ${execution.duration}ms`}
                      </div>
                      {execution.errorMessage && (
                        <div className="text-red-600 text-xs mt-1">{execution.errorMessage}</div>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={
                      execution.status === 'success' ? 'default' :
                      execution.status === 'failed' ? 'destructive' : 'secondary'
                    }>
                      {execution.status.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Activity className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No recent executions</p>
              <p className="text-sm mt-2">Task execution history will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Scheduled Tasks Management Component
function ScheduledTasksContent() {
  const queryClient = useQueryClient();
  const [createMode, setCreateMode] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [taskType, setTaskType] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [schedule, setSchedule] = useState('00:00');

  const { data: scheduledTasks } = useQuery<Array<{
    id: number;
    name: string;
    type: string;
    frequency: string;
    schedule: string;
    isActive: boolean;
    lastRun: Date | null;
    nextRun: Date;
    successCount: number;
    failureCount: number;
    createdAt: Date;
  }>>({
    queryKey: ['/api/admin/automation/scheduled-tasks'],
    refetchInterval: 60000,
  });

  // Create scheduled task mutation
  const createMutation = useMutation({
    mutationFn: (data: { name: string; type: string; frequency: string; schedule: string }) => 
      apiRequest('/api/admin/automation/scheduled-tasks', { 
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/automation/scheduled-tasks'] });
      setCreateMode(false);
      setTaskName('');
      setTaskType('');
      setFrequency('daily');
      setSchedule('00:00');
    }
  });

  // Toggle task mutation
  const toggleMutation = useMutation({
    mutationFn: (data: { id: number; isActive: boolean }) => 
      apiRequest('/api/admin/automation/scheduled-tasks/toggle', { 
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/automation/scheduled-tasks'] });
    }
  });

  // Delete task mutation
  const deleteMutation = useMutation({
    mutationFn: (taskId: number) => 
      apiRequest(`/api/admin/automation/scheduled-tasks/${taskId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/automation/scheduled-tasks'] });
    }
  });

  // Run task now mutation
  const runNowMutation = useMutation({
    mutationFn: (taskId: number) => 
      apiRequest(`/api/admin/automation/scheduled-tasks/${taskId}/run`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/automation/scheduled-tasks'] });
    }
  });

  const handleCreateTask = () => {
    if (taskName.trim() && taskType.trim()) {
      createMutation.mutate({ 
        name: taskName.trim(), 
        type: taskType.trim(), 
        frequency, 
        schedule 
      });
    }
  };

  const handleToggleTask = (id: number, isActive: boolean) => {
    toggleMutation.mutate({ id, isActive: !isActive });
  };

  const handleDeleteTask = (taskId: number) => {
    if (confirm('Are you sure you want to delete this scheduled task?')) {
      deleteMutation.mutate(taskId);
    }
  };

  const handleRunNow = (taskId: number) => {
    if (confirm('Run this task immediately?')) {
      runNowMutation.mutate(taskId);
    }
  };

  const taskTypes = [
    'database_cleanup',
    'backup_creation',
    'user_notification',
    'usage_report',
    'security_scan',
    'performance_optimization',
    'content_moderation',
    'subscription_billing'
  ];

  const frequencies = [
    { value: 'hourly', label: 'Hourly' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' }
  ];

  return (
    <div className="space-y-6">
      {/* Scheduled Tasks Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{scheduledTasks?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Total Tasks</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">
              {scheduledTasks?.filter(t => t.isActive).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Active Tasks</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">
              {scheduledTasks?.reduce((sum, t) => sum + t.successCount, 0) || 0}
            </div>
            <p className="text-xs text-muted-foreground">Total Successes</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">
              {scheduledTasks?.reduce((sum, t) => sum + t.failureCount, 0) || 0}
            </div>
            <p className="text-xs text-muted-foreground">Total Failures</p>
          </CardContent>
        </Card>
      </div>

      {/* Scheduled Tasks Management */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Scheduled Tasks Management
            </CardTitle>
            <Button 
              onClick={() => setCreateMode(true)}
              className="flex items-center gap-2"
              disabled={createMode}
            >
              <Plus className="w-4 h-4" />
              Create Task
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Create Form */}
          {createMode && (
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mb-6">
              <h3 className="font-semibold mb-4">Create New Scheduled Task</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Task Name</label>
                  <input
                    type="text"
                    value={taskName}
                    onChange={(e) => setTaskName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    placeholder="e.g., Daily Database Cleanup"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Task Type</label>
                  <select
                    value={taskType}
                    onChange={(e) => setTaskType(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  >
                    <option value="">Select task type</option>
                    {taskTypes.map(type => (
                      <option key={type} value={type}>
                        {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Frequency</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  >
                    {frequencies.map(freq => (
                      <option key={freq.value} value={freq.value}>{freq.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Schedule Time</label>
                  <input
                    type="time"
                    value={schedule}
                    onChange={(e) => setSchedule(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  />
                </div>
              </div>
              <div className="flex space-x-2 mt-4">
                <Button 
                  onClick={handleCreateTask}
                  disabled={createMutation.isPending || !taskName.trim() || !taskType.trim()}
                >
                  Create Task
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setCreateMode(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Tasks List */}
          {scheduledTasks && scheduledTasks.length > 0 ? (
            <div className="space-y-3">
              {scheduledTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between p-4 border rounded-lg dark:border-gray-700">
                  <div>
                    <div className="font-medium">{task.name}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Type: {task.type.replace(/_/g, ' ')} • 
                      Frequency: {task.frequency} • 
                      Schedule: {task.schedule}
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      Next run: {new Date(task.nextRun).toLocaleString()} • 
                      Success: {task.successCount} • 
                      Failures: {task.failureCount}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={task.isActive ? 'default' : 'secondary'}>
                      {task.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRunNow(task.id)}
                      disabled={runNowMutation.isPending}
                    >
                      Run Now
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleTask(task.id, task.isActive)}
                      disabled={toggleMutation.isPending}
                    >
                      {task.isActive ? 'Disable' : 'Enable'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteTask(task.id)}
                      disabled={deleteMutation.isPending}
                      className="text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No scheduled tasks created</p>
              <p className="text-sm mt-2">Create your first scheduled task to automate operations</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Workflows Management Component
function WorkflowsContent() {
  const queryClient = useQueryClient();
  const [createMode, setCreateMode] = useState(false);
  const [workflowName, setWorkflowName] = useState('');
  const [description, setDescription] = useState('');
  const [trigger, setTrigger] = useState('');

  const { data: workflows } = useQuery<Array<{
    id: number;
    name: string;
    description: string;
    trigger: string;
    isActive: boolean;
    executionCount: number;
    lastExecution: Date | null;
    avgExecutionTime: number;
    successRate: number;
    createdAt: Date;
  }>>({
    queryKey: ['/api/admin/automation/workflows'],
    refetchInterval: 60000,
  });

  // Create workflow mutation
  const createMutation = useMutation({
    mutationFn: (data: { name: string; description: string; trigger: string }) => 
      apiRequest('/api/admin/automation/workflows', { 
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/automation/workflows'] });
      setCreateMode(false);
      setWorkflowName('');
      setDescription('');
      setTrigger('');
    }
  });

  // Toggle workflow mutation
  const toggleMutation = useMutation({
    mutationFn: (data: { id: number; isActive: boolean }) => 
      apiRequest('/api/admin/automation/workflows/toggle', { 
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/automation/workflows'] });
    }
  });

  // Delete workflow mutation
  const deleteMutation = useMutation({
    mutationFn: (workflowId: number) => 
      apiRequest(`/api/admin/automation/workflows/${workflowId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/automation/workflows'] });
    }
  });

  const handleCreateWorkflow = () => {
    if (workflowName.trim() && trigger.trim()) {
      createMutation.mutate({ 
        name: workflowName.trim(), 
        description: description.trim(), 
        trigger: trigger.trim()
      });
    }
  };

  const handleToggleWorkflow = (id: number, isActive: boolean) => {
    toggleMutation.mutate({ id, isActive: !isActive });
  };

  const handleDeleteWorkflow = (workflowId: number) => {
    if (confirm('Are you sure you want to delete this workflow?')) {
      deleteMutation.mutate(workflowId);
    }
  };

  const triggerTypes = [
    'user_registration',
    'subscription_created',
    'subscription_cancelled',
    'payment_failed',
    'transcription_completed',
    'document_uploaded',
    'user_inactive',
    'usage_limit_reached'
  ];

  return (
    <div className="space-y-6">
      {/* Workflows Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{workflows?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Total Workflows</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">
              {workflows?.filter(w => w.isActive).length || 0}
            </div>
            <p className="text-xs text-muted-foreground">Active Workflows</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">
              {workflows?.reduce((sum, w) => sum + w.executionCount, 0) || 0}
            </div>
            <p className="text-xs text-muted-foreground">Total Executions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">
              {workflows && workflows.length > 0 
                ? ((workflows.reduce((sum, w) => sum + w.successRate, 0) / workflows.length).toFixed(1) + '%')
                : '0%'
              }
            </div>
            <p className="text-xs text-muted-foreground">Avg Success Rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Workflows Management */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              Workflow Management
            </CardTitle>
            <Button 
              onClick={() => setCreateMode(true)}
              className="flex items-center gap-2"
              disabled={createMode}
            >
              <Plus className="w-4 h-4" />
              Create Workflow
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Create Form */}
          {createMode && (
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg mb-6">
              <h3 className="font-semibold mb-4">Create New Workflow</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Workflow Name</label>
                  <input
                    type="text"
                    value={workflowName}
                    onChange={(e) => setWorkflowName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    placeholder="e.g., New User Welcome Sequence"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    rows={3}
                    placeholder="Describe what this workflow does..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Trigger Event</label>
                  <select
                    value={trigger}
                    onChange={(e) => setTrigger(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  >
                    <option value="">Select trigger event</option>
                    {triggerTypes.map(triggerType => (
                      <option key={triggerType} value={triggerType}>
                        {triggerType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex space-x-2 mt-4">
                <Button 
                  onClick={handleCreateWorkflow}
                  disabled={createMutation.isPending || !workflowName.trim() || !trigger.trim()}
                >
                  Create Workflow
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setCreateMode(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Workflows List */}
          {workflows && workflows.length > 0 ? (
            <div className="space-y-3">
              {workflows.map((workflow) => (
                <div key={workflow.id} className="flex items-center justify-between p-4 border rounded-lg dark:border-gray-700">
                  <div>
                    <div className="font-medium">{workflow.name}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {workflow.description || 'No description provided'}
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      Trigger: {workflow.trigger.replace(/_/g, ' ')} • 
                      Executions: {workflow.executionCount} • 
                      Success Rate: {workflow.successRate.toFixed(1)}% • 
                      Avg Time: {workflow.avgExecutionTime}ms
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Created: {new Date(workflow.createdAt).toLocaleDateString()} • 
                      Last execution: {workflow.lastExecution 
                        ? new Date(workflow.lastExecution).toLocaleDateString() 
                        : 'Never'
                      }
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={workflow.isActive ? 'default' : 'secondary'}>
                      {workflow.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleWorkflow(workflow.id, workflow.isActive)}
                      disabled={toggleMutation.isPending}
                    >
                      {workflow.isActive ? 'Disable' : 'Enable'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteWorkflow(workflow.id)}
                      disabled={deleteMutation.isPending}
                      className="text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Bot className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No workflows created</p>
              <p className="text-sm mt-2">Create your first workflow to automate user interactions</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Advanced Analytics Overview Component
function ReportsContent() {
  const queryClient = useQueryClient();
  const [showCreateDialog, setShowCreateDialog] = React.useState(false);
  const [newReportForm, setNewReportForm] = React.useState({
    name: '',
    type: 'user_analytics',
    frequency: 'monthly'
  });
  
  const { data: reportsData } = useQuery<Array<{
    id: number;
    name: string;
    type: string;
    status: string;
    schedule: string;
    lastGenerated: string | null;
    isActive: boolean;
  }>>({
    queryKey: ['/api/admin/analytics/reports'],
    enabled: true
  });

  const { data: templatesData } = useQuery<Array<{
    id: number;
    name: string;
    type: string;
    description: string;
    isActive: boolean;
  }>>({
    queryKey: ['/api/admin/analytics/report-templates'],
    enabled: true
  });

  const createReportMutation = useMutation({
    mutationFn: (reportData: { name: string; type: string; frequency: string }) => 
      apiRequest('/api/admin/analytics/reports', {
        method: 'POST',
        body: JSON.stringify(reportData),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/analytics/reports'] });
      setShowCreateDialog(false);
      setNewReportForm({ name: '', type: 'user_analytics', frequency: 'monthly' });
      // Success notification would go here if toast system is available
    },
    onError: (error) => {
      console.error('Failed to create report:', error);
      // Error notification would go here if toast system is available
    }
  });

  const generateReportMutation = useMutation({
    mutationFn: (reportId: number) => apiRequest(`/api/admin/analytics/reports/${reportId}/generate`, {
      method: 'POST'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/analytics/reports'] });
    }
  });

  const toggleReportMutation = useMutation({
    mutationFn: ({ reportId, isActive }: { reportId: number; isActive: boolean }) => 
      apiRequest(`/api/admin/analytics/reports/${reportId}/toggle`, {
        method: 'PATCH', 
        body: JSON.stringify({ isActive }),
        headers: { 'Content-Type': 'application/json' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/analytics/reports'] });
    }
  });

  const handleCreateReport = () => {
    if (newReportForm.name.trim()) {
      createReportMutation.mutate(newReportForm);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Analytics Reports</h2>
          <p className="text-muted-foreground">Manage automated reports and analysis</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create Report
        </Button>
      </div>

      {/* Report Templates */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Report Templates
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {templatesData?.map((template: any) => (
              <Card key={template.id} className="border-2 border-dashed border-gray-200 hover:border-blue-300 cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium">{template.name}</h3>
                    <Badge variant={template.isActive ? "default" : "secondary"}>
                      {template.type}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{template.description}</p>
                  <Button size="sm" className="w-full">Use Template</Button>
                </CardContent>
              </Card>
            )) || (
              <div className="col-span-3 text-center py-8 text-muted-foreground">
                No report templates available
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Existing Reports */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Active Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b">
              <div className="grid grid-cols-7 gap-4 text-sm font-medium text-gray-700">
                <span>Name</span>
                <span>Type</span>
                <span>Frequency</span>
                <span>Status</span>
                <span>Last Generated</span>
                <span>Created</span>
                <span>Actions</span>
              </div>
            </div>
            <div className="divide-y max-h-96 overflow-y-auto">
              {reportsData?.map((report: any) => (
                <div key={report.id} className="px-4 py-3 hover:bg-gray-50">
                  <div className="grid grid-cols-7 gap-4 items-center text-sm">
                    <div className="font-medium">{report.name}</div>
                    <Badge variant="outline">{report.type}</Badge>
                    <span className="capitalize">{report.frequency}</span>
                    <Badge variant={report.isActive ? "default" : "secondary"}>
                      {report.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    <span className="text-muted-foreground">
                      {report.lastGenerated ? new Date(report.lastGenerated).toLocaleDateString() : 'Never'}
                    </span>
                    <span className="text-muted-foreground">
                      {new Date(report.createdAt).toLocaleDateString()}
                    </span>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => generateReportMutation.mutate(report.id)}
                        disabled={generateReportMutation.isPending}
                      >
                        Generate
                      </Button>
                      <Button 
                        size="sm" 
                        variant={report.isActive ? "secondary" : "default"}
                        onClick={() => toggleReportMutation.mutate({ 
                          reportId: report.id, 
                          isActive: !report.isActive 
                        })}
                        disabled={toggleReportMutation.isPending}
                      >
                        {report.isActive ? 'Disable' : 'Enable'}
                      </Button>
                    </div>
                  </div>
                </div>
              )) || (
                <div className="px-4 py-8 text-center text-muted-foreground">
                  No reports configured
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Create Report Dialog */}
      {showCreateDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Create New Report</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowCreateDialog(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Report Name
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter report name"
                  value={newReportForm.name}
                  onChange={(e) => setNewReportForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Report Type
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={newReportForm.type}
                  onChange={(e) => setNewReportForm(prev => ({ ...prev, type: e.target.value }))}
                >
                  <option value="user_analytics">User Analytics</option>
                  <option value="revenue_analytics">Revenue Analytics</option>
                  <option value="content_analytics">Content Analytics</option>
                  <option value="system_analytics">System Analytics</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Frequency
                </label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={newReportForm.frequency}
                  onChange={(e) => setNewReportForm(prev => ({ ...prev, frequency: e.target.value }))}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                </select>
              </div>
            </div>
            
            <div className="flex justify-end gap-2 mt-6">
              <Button
                variant="outline"
                onClick={() => setShowCreateDialog(false)}
                disabled={createReportMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateReport}
                disabled={createReportMutation.isPending || !newReportForm.name.trim()}
              >
                {createReportMutation.isPending ? 'Creating...' : 'Create Report'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InsightsContent() {
  const { data: insightsData } = useQuery<{
    keyMetrics: Array<{
      name: string;
      value: number;
      trend: 'up' | 'down';
      change: number;
    }>;
    insights: Array<{
      id: number;
      type: string;
      title: string;
      description: string;
      priority: 'high' | 'medium' | 'low';
      actionable: boolean;
    }>;
  }>({
    queryKey: ['/api/admin/analytics/insights'],
    enabled: true
  });

  const { data: kpiData } = useQuery<Array<{
    name: string;
    currentValue: number;
    targetValue: number;
    trend: Array<{ date: string; value: number }>;
    status: 'on-track' | 'behind' | 'ahead';
  }>>({
    queryKey: ['/api/admin/analytics/kpi-trends'],
    enabled: true
  });

  const { data: predictionsData } = useQuery<Array<{
    metric: string;
    prediction: number;
    confidence: number;
    timeframe: string;
    factors: string[];
  }>>({
    queryKey: ['/api/admin/analytics/predictions'],
    enabled: true
  });

  const { data: anomaliesData } = useQuery<Array<{
    id: number;
    type: string;
    description: string;
    severity: 'low' | 'medium' | 'high';
    detectedAt: string;
    status: 'open' | 'investigating' | 'resolved';
  }>>({
    queryKey: ['/api/admin/analytics/anomalies'],
    enabled: true
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Business Insights</h2>
        <p className="text-muted-foreground">AI-powered analytics and predictions</p>
      </div>

      {/* Debug info */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-medium mb-2">Debug Info:</h3>
          <div className="text-xs bg-gray-100 p-2 rounded max-h-32 overflow-auto">
            <p>Insights Data: {insightsData ? 'Present' : 'Missing'} {insightsData && JSON.stringify(Object.keys(insightsData))}</p>
            <p>KPI Data: {kpiData ? 'Present' : 'Missing'} {kpiData && `(${kpiData.length} items)`}</p>
            <p>Predictions Data: {predictionsData ? 'Present' : 'Missing'} {predictionsData && `(${predictionsData.length} items)`}</p>
            <p>Anomalies Data: {anomaliesData ? 'Present' : 'Missing'} {anomaliesData && `(${anomaliesData.length} items)`}</p>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      {insightsData?.keyMetrics && insightsData.keyMetrics.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {insightsData?.keyMetrics?.map((metric: any, index: number) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{metric.name}</p>
                    <div className="text-2xl font-bold">{metric.value.toLocaleString()}</div>
                  </div>
                  <div className={`flex items-center gap-1 ${
                    metric.trend === 'up' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {metric.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    <span className="text-sm font-medium">
                      {Math.abs(metric.change)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <Brain className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p>No key metrics data available</p>
        </div>
      )}

      {/* Business Insights */}
      {insightsData?.insights && insightsData?.insights?.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5" />
              Strategic Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {insightsData?.insights?.map((insight: any, index: number) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium">{insight.title}</h3>
                    <Badge variant={
                      insight.priority === 'high' ? 'destructive' : 
                      insight.priority === 'medium' ? 'default' : 'secondary'
                    }>
                      {insight.priority} priority
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{insight.description}</p>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-gray-700">Action Items:</p>
                    <ul className="text-xs text-muted-foreground ml-4">
                      {insight.actionItems.map((item: string, idx: number) => (
                        <li key={idx} className="list-disc">{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <Brain className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p>No business insights available</p>
        </div>
      )}

      {/* KPI Trends */}
      {kpiData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              KPI Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {kpiData.map((kpi: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{kpi.metric}</span>
                      <Badge variant={
                        kpi.status === 'above-target' ? 'default' :
                        kpi.status === 'on-track' ? 'secondary' : 'destructive'
                      }>
                        {kpi.status.replace('-', ' ')}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Target: {kpi.target.toLocaleString()} | Current: {kpi.value.toLocaleString()}
                    </div>
                  </div>
                  <div className={`flex items-center gap-1 ${
                    kpi.change > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {kpi.change > 0 ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    <span className="text-sm font-medium">
                      {Math.abs(kpi.change)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Predictions */}
      {predictionsData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5" />
              Predictive Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {predictionsData.map((prediction: any, index: number) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium">{prediction.metric}</h3>
                    <div className="text-sm text-muted-foreground">
                      {Math.round(prediction.confidence * 100)}% confident
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mb-3">
                    <div className="text-2xl font-bold">
                      {prediction.prediction.toLocaleString()}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      predicted value
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs font-medium text-gray-700">Key Factors:</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {prediction.factors.map((factor: string, idx: number) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {factor}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-700">Recommendations:</p>
                      <ul className="text-xs text-muted-foreground ml-4 mt-1">
                        {prediction.recommendations.map((rec: string, idx: number) => (
                          <li key={idx} className="list-disc">{rec}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Anomalies */}
      {anomaliesData && anomaliesData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Anomaly Detection
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {anomaliesData.map((anomaly: any) => (
                <div key={anomaly.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={
                        anomaly.severity === 'high' ? 'destructive' :
                        anomaly.severity === 'medium' ? 'default' : 'secondary'
                      }>
                        {anomaly.severity}
                      </Badge>
                      <span className="font-medium">{anomaly.metric}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{anomaly.description}</p>
                    <div className="text-xs text-muted-foreground mt-1">
                      Expected: {anomaly.expectedValue} | Actual: {anomaly.actualValue}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(anomaly.detectedAt).toLocaleDateString()}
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

function AdvancedAnalyticsContent() {
  const { data: analyticsOverview, isLoading } = useQuery<{
    totalRevenue: number;
    monthlyGrowth: number;
    activeUsers: number;
    conversionRate: number;
    churnRate: number;
    avgSessionDuration: number;
    totalTranscriptions: number;
    aiUsageHours: number;
  }>({
    queryKey: ['/api/admin/analytics/overview'],
    refetchInterval: 300000, // 5 minutes
  });

  const { data: revenueChart } = useQuery<Array<{
    month: string;
    revenue: number;
    subscriptions: number;
    churn: number;
  }>>({
    queryKey: ['/api/admin/analytics/revenue-chart'],
    refetchInterval: 600000, // 10 minutes
  });

  const { data: userMetrics } = useQuery<Array<{
    date: string;
    newUsers: number;
    activeUsers: number;
    retainedUsers: number;
  }>>({
    queryKey: ['/api/admin/analytics/user-metrics'],
    refetchInterval: 300000,
  });

  const { data: topFeatures } = useQuery<Array<{
    feature: string;
    usage: number;
    growth: number;
    revenue: number;
  }>>({
    queryKey: ['/api/admin/analytics/top-features'],
    refetchInterval: 600000,
  });

  return (
    <div className="space-y-6">
      {/* Analytics Overview KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                <div className="text-2xl font-bold">${analyticsOverview?.totalRevenue?.toLocaleString() || 0}</div>
                <p className={`text-xs ${(analyticsOverview?.monthlyGrowth || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {(analyticsOverview?.monthlyGrowth || 0) >= 0 ? '+' : ''}{analyticsOverview?.monthlyGrowth?.toFixed(1) || 0}% from last month
                </p>
              </div>
              <DollarSign className="h-4 w-4 text-muted-foreground ml-auto" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Users</p>
                <div className="text-2xl font-bold">{analyticsOverview?.activeUsers?.toLocaleString() || 0}</div>
                <p className="text-xs text-blue-600">
                  {((analyticsOverview?.conversionRate || 0) * 100).toFixed(1)}% conversion rate
                </p>
              </div>
              <Users className="h-4 w-4 text-muted-foreground ml-auto" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Churn Rate</p>
                <div className={`text-2xl font-bold ${(analyticsOverview?.churnRate || 0) > 0.05 ? 'text-red-600' : 'text-green-600'}`}>
                  {((analyticsOverview?.churnRate || 0) * 100).toFixed(1)}%
                </div>
                <p className="text-xs text-gray-600">
                  Avg session: {Math.round(analyticsOverview?.avgSessionDuration || 0)}min
                </p>
              </div>
              <TrendingDown className="h-4 w-4 text-muted-foreground ml-auto" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div>
                <p className="text-sm font-medium text-muted-foreground">AI Usage</p>
                <div className="text-2xl font-bold">{analyticsOverview?.aiUsageHours?.toLocaleString() || 0}h</div>
                <p className="text-xs text-purple-600">
                  {analyticsOverview?.totalTranscriptions?.toLocaleString() || 0} transcriptions
                </p>
              </div>
              <Brain className="h-4 w-4 text-muted-foreground ml-auto" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Revenue & Growth Trends
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading revenue data...</div>
          ) : revenueChart && revenueChart.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    ${revenueChart[revenueChart.length - 1]?.revenue.toLocaleString() || 0}
                  </div>
                  <p className="text-sm text-gray-600">This Month</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {revenueChart[revenueChart.length - 1]?.subscriptions || 0}
                  </div>
                  <p className="text-sm text-gray-600">New Subscriptions</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {revenueChart[revenueChart.length - 1]?.churn || 0}
                  </div>
                  <p className="text-sm text-gray-600">Churned Users</p>
                </div>
              </div>
              <div className="space-y-2">
                {revenueChart.slice(-6).map((data, index) => (
                  <div key={data.month} className="flex items-center justify-between p-3 border rounded-lg dark:border-gray-700">
                    <div className="flex items-center space-x-3">
                      <div className="text-sm font-medium">{data.month}</div>
                    </div>
                    <div className="flex items-center space-x-6 text-sm">
                      <div className="text-green-600 font-medium">
                        ${data.revenue.toLocaleString()}
                      </div>
                      <div className="text-blue-600">
                        +{data.subscriptions} subs
                      </div>
                      <div className="text-red-600">
                        -{data.churn} churn
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <TrendingUp className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No revenue data available</p>
              <p className="text-sm mt-2">Revenue analytics will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* User Metrics and Top Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* User Growth */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              User Growth Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            {userMetrics && userMetrics.length > 0 ? (
              <div className="space-y-3">
                {userMetrics.slice(-7).map((metric) => (
                  <div key={metric.date} className="flex items-center justify-between p-2 border rounded dark:border-gray-700">
                    <div className="text-sm font-medium">
                      {new Date(metric.date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center space-x-4 text-sm">
                      <div className="text-green-600">+{metric.newUsers} new</div>
                      <div className="text-blue-600">{metric.activeUsers} active</div>
                      <div className="text-purple-600">{metric.retainedUsers} retained</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Users className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm">No user metrics available</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Features */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="w-5 h-5" />
              Top Performing Features
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topFeatures && topFeatures.length > 0 ? (
              <div className="space-y-3">
                {topFeatures.map((feature, index) => (
                  <div key={feature.feature} className="flex items-center justify-between p-3 border rounded-lg dark:border-gray-700">
                    <div className="flex items-center space-x-3">
                      <div className="text-lg font-bold text-gray-400">#{index + 1}</div>
                      <div>
                        <div className="font-medium capitalize">
                          {feature.feature.replace(/_/g, ' ')}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {feature.usage.toLocaleString()} uses
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">${feature.revenue.toLocaleString()}</div>
                      <div className={`text-sm ${feature.growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {feature.growth >= 0 ? '+' : ''}{feature.growth.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Star className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm">No feature data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Proration Manager Content Component
function ProrationManagerContent() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Proration Manager
          </CardTitle>
          <CardDescription>
            Manage subscription plan changes, calculate prorations, and handle billing adjustments
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Calculator className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p>Proration management system</p>
            <p className="text-sm mt-2">Subscription plan change calculations and billing adjustments</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Phase 8: Server Monitoring Components
function ServerResourcesContent() {
  const { data: resources, isLoading } = useQuery<{
    cpu: {
      usage: number;
      cores: number;
      loadAverage: number[];
      processes: number;
    };
    memory: {
      total: number;
      used: number;
      free: number;
      usagePercent: number;
      buffers: number;
      cached: number;
    };
    disk: {
      total: number;
      used: number;
      free: number;
      usagePercent: number;
      readSpeed: number;
      writeSpeed: number;
    };
    network: {
      bytesReceived: number;
      bytesSent: number;
      packetsReceived: number;
      packetsSent: number;
      activeConnections: number;
    };
    uptime: number;
    timestamp: Date;
  }>({
    queryKey: ['/api/admin/server/resources'],
    refetchInterval: 5000, // 5-second refresh
  });

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-300 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!resources) {
    return (
      <div className="text-center py-8">
        <Server className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <p className="text-gray-500">Unable to load server resources</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Real-time Update Indicator */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Server Resources</h1>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          Live Updates (5s)
        </div>
      </div>

      {/* Resource Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">CPU Usage</p>
                <p className="text-2xl font-bold">{resources.cpu.usage.toFixed(1)}%</p>
              </div>
              <Cpu className={`h-8 w-8 ${resources.cpu.usage > 80 ? 'text-red-500' : resources.cpu.usage > 60 ? 'text-yellow-500' : 'text-green-500'}`} />
            </div>
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${resources.cpu.usage > 80 ? 'bg-red-500' : resources.cpu.usage > 60 ? 'bg-yellow-500' : 'bg-green-500'}`}
                  style={{ width: `${Math.min(resources.cpu.usage, 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">{resources.cpu.cores} cores, {resources.cpu.processes} processes</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Memory Usage</p>
                <p className="text-2xl font-bold">{resources.memory.usagePercent}%</p>
              </div>
              <Activity className={`h-8 w-8 ${resources.memory.usagePercent > 80 ? 'text-red-500' : resources.memory.usagePercent > 60 ? 'text-yellow-500' : 'text-green-500'}`} />
            </div>
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${resources.memory.usagePercent > 80 ? 'bg-red-500' : resources.memory.usagePercent > 60 ? 'bg-yellow-500' : 'bg-green-500'}`}
                  style={{ width: `${Math.min(resources.memory.usagePercent, 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">{formatBytes(resources.memory.used)} / {formatBytes(resources.memory.total)}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Disk Usage</p>
                <p className="text-2xl font-bold">{resources.disk.usagePercent}%</p>
              </div>
              <Database className={`h-8 w-8 ${resources.disk.usagePercent > 80 ? 'text-red-500' : resources.disk.usagePercent > 60 ? 'text-yellow-500' : 'text-green-500'}`} />
            </div>
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${resources.disk.usagePercent > 80 ? 'bg-red-500' : resources.disk.usagePercent > 60 ? 'bg-yellow-500' : 'bg-green-500'}`}
                  style={{ width: `${Math.min(resources.disk.usagePercent, 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">{formatBytes(resources.disk.used)} / {formatBytes(resources.disk.total)}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Uptime</p>
                <p className="text-2xl font-bold">{formatUptime(resources.uptime)}</p>
              </div>
              <Clock className="h-8 w-8 text-blue-500" />
            </div>
            <div className="mt-2">
              <p className="text-xs text-gray-500">Server running continuously</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Resource Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="w-5 h-5" />
              CPU Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Usage:</span>
                <span className="font-mono">{resources.cpu.usage.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between">
                <span>Cores:</span>
                <span className="font-mono">{resources.cpu.cores}</span>
              </div>
              <div className="flex justify-between">
                <span>Processes:</span>
                <span className="font-mono">{resources.cpu.processes}</span>
              </div>
              <div className="flex justify-between">
                <span>Load Average:</span>
                <span className="font-mono">{resources.cpu.loadAverage.map(l => l.toFixed(2)).join(', ')}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Memory Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Memory Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Total:</span>
                <span className="font-mono">{formatBytes(resources.memory.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Used:</span>
                <span className="font-mono">{formatBytes(resources.memory.used)}</span>
              </div>
              <div className="flex justify-between">
                <span>Free:</span>
                <span className="font-mono">{formatBytes(resources.memory.free)}</span>
              </div>
              <div className="flex justify-between">
                <span>Buffers:</span>
                <span className="font-mono">{formatBytes(resources.memory.buffers)}</span>
              </div>
              <div className="flex justify-between">
                <span>Cached:</span>
                <span className="font-mono">{formatBytes(resources.memory.cached)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Network Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Network className="w-5 h-5" />
              Network Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Bytes Received:</span>
                <span className="font-mono">{formatBytes(resources.network.bytesReceived)}</span>
              </div>
              <div className="flex justify-between">
                <span>Bytes Sent:</span>
                <span className="font-mono">{formatBytes(resources.network.bytesSent)}</span>
              </div>
              <div className="flex justify-between">
                <span>Packets Received:</span>
                <span className="font-mono">{resources.network.packetsReceived.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Packets Sent:</span>
                <span className="font-mono">{resources.network.packetsSent.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Active Connections:</span>
                <span className="font-mono">{resources.network.activeConnections}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Disk I/O */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Disk I/O
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Total Space:</span>
                <span className="font-mono">{formatBytes(resources.disk.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Used:</span>
                <span className="font-mono">{formatBytes(resources.disk.used)}</span>
              </div>
              <div className="flex justify-between">
                <span>Free:</span>
                <span className="font-mono">{formatBytes(resources.disk.free)}</span>
              </div>
              <div className="flex justify-between">
                <span>Read Speed:</span>
                <span className="font-mono">{resources.disk.readSpeed} MB/s</span>
              </div>
              <div className="flex justify-between">
                <span>Write Speed:</span>
                <span className="font-mono">{resources.disk.writeSpeed} MB/s</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Last Updated */}
      <div className="text-center text-sm text-gray-500">
        Last updated: {new Date(resources.timestamp).toLocaleString()}
      </div>
    </div>
  );
}

function ServerPerformanceContent() {
  const { data: performance, isLoading } = useQuery<{
    responseTime: {
      average: number;
      p95: number;
      p99: number;
      slowestEndpoints: Array<{
        endpoint: string;
        averageTime: number;
        requestCount: number;
      }>;
    };
    throughput: {
      requestsPerSecond: number;
      requestsLast5Minutes: number;
      requestsToday: number;
      peakRPS: number;
    };
    errors: {
      errorRate: number;
      errorsLast5Minutes: number;
      errorsToday: number;
      errorsByType: Array<{
        type: string;
        count: number;
        percentage: number;
      }>;
    };
    activeUsers: {
      current: number;
      peak: number;
      authenticated: number;
      anonymous: number;
    };
  }>({
    queryKey: ['/api/admin/server/performance'],
    refetchInterval: 5000, // 5-second refresh
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-300 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!performance) {
    return (
      <div className="text-center py-8">
        <TrendingUp className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <p className="text-gray-500">Unable to load performance data</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Real-time Update Indicator */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Server Performance</h1>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          Live Updates (5s)
        </div>
      </div>

      {/* Performance Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Avg Response Time</p>
                <p className="text-2xl font-bold">{performance.responseTime.average}ms</p>
              </div>
              <Timer className={`h-8 w-8 ${performance.responseTime.average > 500 ? 'text-red-500' : performance.responseTime.average > 200 ? 'text-yellow-500' : 'text-green-500'}`} />
            </div>
            <div className="mt-2">
              <p className="text-xs text-gray-500">P95: {performance.responseTime.p95}ms</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Requests/Second</p>
                <p className="text-2xl font-bold">{performance.throughput.requestsPerSecond}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-500" />
            </div>
            <div className="mt-2">
              <p className="text-xs text-gray-500">Peak: {performance.throughput.peakRPS} RPS</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Error Rate</p>
                <p className="text-2xl font-bold">{performance.errors.errorRate.toFixed(2)}%</p>
              </div>
              <AlertTriangle className={`h-8 w-8 ${performance.errors.errorRate > 2 ? 'text-red-500' : performance.errors.errorRate > 1 ? 'text-yellow-500' : 'text-green-500'}`} />
            </div>
            <div className="mt-2">
              <p className="text-xs text-gray-500">{performance.errors.errorsLast5Minutes} errors (5min)</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Users</p>
                <p className="text-2xl font-bold">{performance.activeUsers.current}</p>
              </div>
              <Users className="h-8 w-8 text-purple-500" />
            </div>
            <div className="mt-2">
              <p className="text-xs text-gray-500">Peak: {performance.activeUsers.peak}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Response Time Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="w-5 h-5" />
              Response Time Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Average:</span>
                <span className="font-mono">{performance.responseTime.average}ms</span>
              </div>
              <div className="flex justify-between">
                <span>95th Percentile:</span>
                <span className="font-mono">{performance.responseTime.p95}ms</span>
              </div>
              <div className="flex justify-between">
                <span>99th Percentile:</span>
                <span className="font-mono">{performance.responseTime.p99}ms</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Throughput Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Throughput Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Current RPS:</span>
                <span className="font-mono">{performance.throughput.requestsPerSecond}</span>
              </div>
              <div className="flex justify-between">
                <span>Last 5 Minutes:</span>
                <span className="font-mono">{performance.throughput.requestsLast5Minutes.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Today:</span>
                <span className="font-mono">{performance.throughput.requestsToday.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Peak RPS:</span>
                <span className="font-mono">{performance.throughput.peakRPS}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Error Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Error Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Error Rate:</span>
                <span className="font-mono">{performance.errors.errorRate.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between">
                <span>Last 5 Minutes:</span>
                <span className="font-mono">{performance.errors.errorsLast5Minutes}</span>
              </div>
              <div className="flex justify-between">
                <span>Today:</span>
                <span className="font-mono">{performance.errors.errorsToday}</span>
              </div>
              <div className="mt-4">
                <h4 className="font-medium mb-2">Error Types</h4>
                {performance.errors.errorsByType.map((error, index) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span>{error.type}:</span>
                    <span>{error.count} ({error.percentage}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Active Users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              User Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Current Active:</span>
                <span className="font-mono">{performance.activeUsers.current}</span>
              </div>
              <div className="flex justify-between">
                <span>Peak Today:</span>
                <span className="font-mono">{performance.activeUsers.peak}</span>
              </div>
              <div className="flex justify-between">
                <span>Authenticated:</span>
                <span className="font-mono">{performance.activeUsers.authenticated}</span>
              </div>
              <div className="flex justify-between">
                <span>Anonymous:</span>
                <span className="font-mono">{performance.activeUsers.anonymous}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Slowest Endpoints */}
      <Card>
        <CardHeader>
          <CardTitle>Slowest Endpoints</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {performance.responseTime.slowestEndpoints.map((endpoint, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <div>
                  <p className="font-mono text-sm">{endpoint.endpoint}</p>
                  <p className="text-xs text-gray-500">{endpoint.requestCount} requests</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{endpoint.averageTime}ms</p>
                  <p className="text-xs text-gray-500">avg time</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ServerHealthContent() {
  const { data: health, isLoading } = useQuery<{
    status: 'healthy' | 'warning' | 'critical';
    services: Array<{
      name: string;
      status: 'up' | 'down' | 'degraded';
      responseTime: number;
      lastCheck: Date;
    }>;
    database: {
      status: 'connected' | 'disconnected' | 'slow';
      connectionCount: number;
      queryTime: number;
      slowQueries: Array<{
        query: string;
        duration: number;
        timestamp: Date;
      }>;
    };
    caching: {
      hitRate: number;
      totalHits: number;
      totalMisses: number;
      cacheSize: number;
    };
    alerts: Array<{
      level: 'info' | 'warning' | 'error';
      message: string;
      timestamp: Date;
      resolved: boolean;
    }>;
  }>({
    queryKey: ['/api/admin/server/health'],
    refetchInterval: 5000, // 5-second refresh
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-300 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!health) {
    return (
      <div className="text-center py-8">
        <CheckCircle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <p className="text-gray-500">Unable to load health data</p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'up':
      case 'connected':
        return 'text-green-500';
      case 'warning':
      case 'degraded':
      case 'slow':
        return 'text-yellow-500';
      case 'critical':
      case 'down':
      case 'disconnected':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'up':
      case 'connected':
        return <CheckCircle className="w-4 h-4" />;
      case 'warning':
      case 'degraded':
      case 'slow':
        return <AlertTriangle className="w-4 h-4" />;
      case 'critical':
      case 'down':
      case 'disconnected':
        return <XCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Real-time Update Indicator */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Server Health</h1>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          Live Updates (5s)
        </div>
      </div>

      {/* Overall System Status */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center space-x-4">
            <div className={`flex items-center gap-2 ${getStatusColor(health.status)}`}>
              {getStatusIcon(health.status)}
              <span className="text-2xl font-bold capitalize">{health.status}</span>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500">Overall System Status</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Services Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="w-5 h-5" />
            Service Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {health.services.map((service, index) => (
              <div key={index} className="p-4 border rounded-lg dark:border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium">{service.name}</h3>
                  <div className={`flex items-center gap-1 ${getStatusColor(service.status)}`}>
                    {getStatusIcon(service.status)}
                    <span className="text-sm capitalize">{service.status}</span>
                  </div>
                </div>
                <div className="text-sm text-gray-500">
                  <p>Response: {service.responseTime}ms</p>
                  <p>Checked: {new Date(service.lastCheck).toLocaleTimeString()}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* System Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Database Health */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Database Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span>Status:</span>
                <div className={`flex items-center gap-1 ${getStatusColor(health.database.status)}`}>
                  {getStatusIcon(health.database.status)}
                  <span className="capitalize">{health.database.status}</span>
                </div>
              </div>
              <div className="flex justify-between">
                <span>Connections:</span>
                <span className="font-mono">{health.database.connectionCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Query Time:</span>
                <span className="font-mono">{health.database.queryTime}ms</span>
              </div>
              {health.database.slowQueries.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Slow Queries</h4>
                  {health.database.slowQueries.map((query, index) => (
                    <div key={index} className="text-sm bg-gray-50 dark:bg-gray-800 p-2 rounded">
                      <p className="font-mono text-xs break-all">{query.query}</p>
                      <p className="text-gray-500 mt-1">{query.duration}ms - {new Date(query.timestamp).toLocaleTimeString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Cache Performance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5" />
              Cache Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Hit Rate:</span>
                <span className="font-mono">{health.caching.hitRate.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${health.caching.hitRate > 80 ? 'bg-green-500' : health.caching.hitRate > 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(health.caching.hitRate, 100)}%` }}
                />
              </div>
              <div className="flex justify-between">
                <span>Total Hits:</span>
                <span className="font-mono">{health.caching.totalHits.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Misses:</span>
                <span className="font-mono">{health.caching.totalMisses.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Cache Size:</span>
                <span className="font-mono">{health.caching.cacheSize} MB</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            System Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {health.alerts.length === 0 ? (
              <p className="text-center text-gray-500 py-4">No active alerts</p>
            ) : (
              health.alerts.map((alert, index) => (
                <div key={index} className={`p-3 rounded-lg border-l-4 ${
                  alert.level === 'error' ? 'border-red-500 bg-red-50 dark:bg-red-900/20' :
                  alert.level === 'warning' ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' :
                  'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        alert.level === 'error' ? 'bg-red-500' :
                        alert.level === 'warning' ? 'bg-yellow-500' :
                        'bg-blue-500'
                      }`} />
                      <span className="font-medium">{alert.message}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {alert.resolved ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <Clock className="w-4 h-4 text-gray-400" />
                      )}
                      <span className="text-sm text-gray-500">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
