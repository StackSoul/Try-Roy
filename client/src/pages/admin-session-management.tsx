import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  Users, 
  Clock, 
  Activity, 
  Globe, 
  AlertTriangle,
  Eye,
  Power,
  Map,
  BarChart3,
  UserCheck,
  Timer,
  TrendingUp
} from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { formatDistanceToNow, format } from 'date-fns';

interface SessionAnalytics {
  totalActiveSessions: number;
  averageSessionDuration: number;
  totalSessions24h: number;
  topLocations: Array<{ location: string; count: number }>;
  securityAlerts: number;
}

interface ActiveUser {
  userId: number;
  userName: string;
  userEmail: string;
  sessionId: string;
  loginAt: Date;
  lastActivityAt: Date;
  pageViews: number;
  actionsCount: number;
  location?: any;
}

interface RealtimeActiveUsers {
  count: number;
  users: ActiveUser[];
}

interface UserSessionDetails {
  totalSessions: number;
  averageDuration: number;
  lastLogin: Date | null;
  currentSessions: number;
  topPages: Array<{ page: string; visits: number }>;
  topFeatures: Array<{ feature: string; uses: number }>;
}

function SessionOverview() {
  const { data: analytics, isLoading } = useQuery<SessionAnalytics>({
    queryKey: ['/api/admin/sessions/analytics'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 bg-gray-200 rounded w-20"></div>
              <div className="h-4 w-4 bg-gray-200 rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-24"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!analytics) return null;

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
          <Users className="h-4 w-4 text-blue-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">{analytics.totalActiveSessions}</div>
          <p className="text-xs text-blue-600/70">Currently online</p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Avg Session Duration</CardTitle>
          <Clock className="h-4 w-4 text-green-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {formatDuration(analytics.averageSessionDuration)}
          </div>
          <p className="text-xs text-green-600/70">Per session</p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Sessions Today</CardTitle>
          <Activity className="h-4 w-4 text-purple-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-600">{analytics.totalSessions24h}</div>
          <p className="text-xs text-purple-600/70">Last 24 hours</p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Security Alerts</CardTitle>
          <AlertTriangle className="h-4 w-4 text-orange-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">{analytics.securityAlerts}</div>
          <p className="text-xs text-orange-600/70">Unresolved</p>
        </CardContent>
      </Card>
    </div>
  );
}

function ActiveSessionsTable() {
  const { data: activeUsers, isLoading, refetch } = useQuery<RealtimeActiveUsers>({
    queryKey: ['/api/admin/sessions/active'],
    refetchInterval: 5000, // Refresh every 5 seconds for real-time updates
  });

  const terminateSessionMutation = useMutation({
    mutationFn: (sessionId: string) => 
      apiRequest(`/api/admin/sessions/${sessionId}/terminate`, {
        method: 'POST',
      }),
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries({ queryKey: ['/api/admin/sessions/analytics'] });
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Active Users
          </CardTitle>
          <CardDescription>Real-time active user sessions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="h-3 bg-gray-200 rounded w-24"></div>
                </div>
                <div className="h-8 bg-gray-200 rounded w-20"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!activeUsers) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-green-600" />
          Active Users ({activeUsers.count})
        </CardTitle>
        <CardDescription>
          Real-time active user sessions (updated every 5 seconds)
        </CardDescription>
      </CardHeader>
      <CardContent>
        {activeUsers.users.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No active users at the moment</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeUsers.users.map((user) => (
              <div key={user.sessionId} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="flex flex-col">
                    <div className="font-medium">{user.userName}</div>
                    <div className="text-sm text-gray-500">{user.userEmail}</div>
                  </div>
                  <div className="flex flex-col text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Timer className="h-3 w-3" />
                      Active: {formatDistanceToNow(new Date(user.lastActivityAt), { addSuffix: true })}
                    </div>
                    <div className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      {user.pageViews} views, {user.actionsCount} actions
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="secondary" className="text-green-600">
                    Online
                  </Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => terminateSessionMutation.mutate(user.sessionId)}
                    disabled={terminateSessionMutation.isPending}
                  >
                    <Power className="h-3 w-3 mr-1" />
                    Terminate
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SessionLocations() {
  const { data: locations, isLoading } = useQuery<Array<{ location: string; count: number }>>({
    queryKey: ['/api/admin/sessions/locations'],
    refetchInterval: 60000, // Refresh every minute
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Map className="h-5 w-5" />
            Session Locations
          </CardTitle>
        </CardHeader>
        <CardContent className="animate-pulse space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="h-4 bg-gray-200 rounded w-24"></div>
              <div className="h-4 bg-gray-200 rounded w-8"></div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (!locations) return null;

  const totalSessions = locations.reduce((sum, loc) => sum + loc.count, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-blue-600" />
          Session Locations
        </CardTitle>
        <CardDescription>Geographic distribution of active sessions</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {locations.map((location) => (
            <div key={location.location} className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="font-medium">{location.location}</div>
                <Badge variant="outline">{location.count} sessions</Badge>
              </div>
              <div className="flex items-center space-x-2">
                <Progress 
                  value={(location.count / totalSessions) * 100} 
                  className="w-20" 
                />
                <span className="text-sm text-gray-500 w-12 text-right">
                  {Math.round((location.count / totalSessions) * 100)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function SessionManagementContent() {
  const [refreshInterval, setRefreshInterval] = useState(5000);

  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/sessions/active'] });
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Session Management</h1>
          <p className="text-gray-500">
            Monitor real-time user sessions, activity patterns, and security events
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="text-green-600">
            Live Updates
          </Badge>
          <select
            className="px-3 py-1 border rounded-md text-sm"
            value={refreshInterval}
            onChange={(e) => setRefreshInterval(Number(e.target.value))}
          >
            <option value={1000}>1s refresh</option>
            <option value={5000}>5s refresh</option>
            <option value={10000}>10s refresh</option>
            <option value={30000}>30s refresh</option>
          </select>
        </div>
      </div>

      <SessionOverview />

      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="active" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Active Sessions
          </TabsTrigger>
          <TabsTrigger value="locations" className="flex items-center gap-2">
            <Map className="h-4 w-4" />
            Locations
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-6">
          <ActiveSessionsTable />
        </TabsContent>

        <TabsContent value="locations" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <SessionLocations />
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  Session Trends
                </CardTitle>
                <CardDescription>Session activity over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Session trend charts coming soon</p>
                  <p className="text-sm">Real-time session data is available above</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Session Duration Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Duration analytics coming soon</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Peak Activity Times</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Activity analytics coming soon</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Security Events</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Security monitoring coming soon</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default SessionManagementContent;