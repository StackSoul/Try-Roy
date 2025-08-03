import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { RefreshCw, Zap, TrendingUp, Database, Clock } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalEntries: number;
  memoryUsage: string;
}

interface PerformanceData {
  cacheStats: CacheStats;
  performance: {
    avgResponseTime: string;
    cacheHitRate: string;
    memoryUsage: string;
    lastUpdated: string;
  };
  optimizations: {
    contentReduction: string;
    tokenOptimization: string;
    temperatureOptimization: string;
    timeoutOptimization: string;
  };
  message: string;
}

export function AIPerformanceMonitor() {
  const [isVisible, setIsVisible] = useState(false);

  const { data: performanceData, refetch, isLoading, error } = useQuery<PerformanceData>({
    queryKey: ['/api/ai-cache/stats'],
    enabled: isVisible,
    refetchInterval: isVisible ? 30000 : false, // Refresh every 30 seconds when visible
  });

  const formatHitRate = (hitRate: number) => {
    return `${(hitRate * 100).toFixed(1)}%`;
  };

  const getPerformanceStatus = (hitRate: string) => {
    const rate = parseFloat(hitRate);
    if (rate >= 50) return { color: 'bg-green-500', text: 'Excellent' };
    if (rate >= 25) return { color: 'bg-yellow-500', text: 'Good' };
    return { color: 'bg-blue-500', text: 'Building Cache' };
  };

  if (!isVisible) {
    return null;
  }

  return (
    <Card className="fixed bottom-4 right-4 z-50 w-80 bg-background/95 backdrop-blur-sm border shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Zap className="w-4 h-4" />
            AI Performance Monitor
          </CardTitle>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
            >
              <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsVisible(false)}
            >
              ×
            </Button>
          </div>
        </div>
        {performanceData && (
          <CardDescription className="text-xs">
            {performanceData.message}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        {error && (
          <div className="text-sm text-muted-foreground text-center py-2">
            Failed to load performance data
          </div>
        )}

        {isLoading && (
          <div className="text-sm text-muted-foreground text-center py-2">
            Loading performance data...
          </div>
        )}

        {performanceData && (
          <>
            {/* Cache Performance */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Cache Performance</span>
                <Badge 
                  variant="secondary" 
                  className={`${getPerformanceStatus(performanceData.performance.cacheHitRate).color} text-white text-xs`}
                >
                  {getPerformanceStatus(performanceData.performance.cacheHitRate).text}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-muted-foreground">Hit Rate</div>
                  <div className="font-medium">{performanceData.performance.cacheHitRate}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Response Time</div>
                  <div className="font-medium">{performanceData.performance.avgResponseTime}</div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Cache Statistics */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Database className="w-3 h-3" />
                <span className="text-sm font-medium">Cache Stats</span>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-muted-foreground">Hits</div>
                  <div className="font-medium text-green-600">{performanceData.cacheStats.hits}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Misses</div>
                  <div className="font-medium text-orange-600">{performanceData.cacheStats.misses}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Entries</div>
                  <div className="font-medium">{performanceData.cacheStats.totalEntries}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Memory</div>
                  <div className="font-medium">{performanceData.performance.memoryUsage}</div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Optimizations */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-3 h-3" />
                <span className="text-sm font-medium">Optimizations</span>
              </div>
              
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Content Reduction</span>
                  <span className="font-medium">{performanceData.optimizations.contentReduction}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Token Limit</span>
                  <span className="font-medium">{performanceData.optimizations.tokenOptimization}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Temperature</span>
                  <span className="font-medium">{performanceData.optimizations.temperatureOptimization}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Timeout</span>
                  <span className="font-medium">{performanceData.optimizations.timeoutOptimization}</span>
                </div>
              </div>
            </div>

            {/* Last Updated */}
            <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground pt-2">
              <Clock className="w-3 h-3" />
              Updated: {new Date(performanceData.performance.lastUpdated).toLocaleTimeString()}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default AIPerformanceMonitor;