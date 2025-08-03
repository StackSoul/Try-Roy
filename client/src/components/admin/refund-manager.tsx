import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  RefreshCw, 
  DollarSign, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Calculator,
  CreditCard
} from 'lucide-react';
import { format } from 'date-fns';

interface RefundCalculation {
  id: number;
  userId: number;
  subscriptionId: number;
  invoiceId: string;
  refundType: string;
  refundReason: string;
  originalAmount: string;
  refundAmount: string;
  refundStatus: string;
  calculatedBy: number;
  createdAt: string;
  metadata?: any;
}

interface RefundPreview {
  originalAmount: number;
  refundAmount: number;
  refundType: string;
  invoiceId: string;
}

export default function RefundManager() {
  const { toast } = useToast();
  const [calculations, setCalculations] = useState<RefundCalculation[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculate' | 'history'>('calculate');

  // Refund calculation form state
  const [refundForm, setRefundForm] = useState({
    userId: '',
    subscriptionId: '',
    refundType: 'full',
    refundReason: '',
    partialRefundPercentage: '',
    customRefundAmount: ''
  });

  const [preview, setPreview] = useState<RefundPreview | null>(null);

  const calculateRefund = async () => {
    try {
      if (!refundForm.userId || !refundForm.subscriptionId || !refundForm.refundReason) {
        toast({
          title: "Missing Information",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      setLoading(true);
      const requestBody: any = {
        userId: parseInt(refundForm.userId),
        subscriptionId: refundForm.subscriptionId,
        refundType: refundForm.refundType,
        refundReason: refundForm.refundReason
      };

      if (refundForm.refundType === 'partial' && refundForm.partialRefundPercentage) {
        requestBody.partialRefundPercentage = parseFloat(refundForm.partialRefundPercentage);
      }

      if (refundForm.refundType === 'custom' && refundForm.customRefundAmount) {
        requestBody.customRefundAmount = parseFloat(refundForm.customRefundAmount);
      }

      const response = await apiRequest('/api/admin/refunds/calculate', {
        method: 'POST',
        body: JSON.stringify(requestBody)
      });

      setPreview(response.preview);
      toast({
        title: "Refund Calculated",
        description: `Refund amount: $${response.preview.refundAmount.toFixed(2)}`,
        variant: "default"
      });
    } catch (error: any) {
      console.error('Error calculating refund:', error);
      toast({
        title: "Calculation Failed",
        description: error.message || "Failed to calculate refund",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadUserRefunds = async (userId: string) => {
    try {
      if (!userId) return;
      
      setLoading(true);
      const response = await apiRequest(`/api/admin/refunds/${userId}`, {
        method: 'GET'
      });
      
      setCalculations(response.refundCalculations || []);
    } catch (error) {
      console.error('Error loading refunds:', error);
      toast({
        title: "Error",
        description: "Failed to load user refunds",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getRefundTypeColor = (type: string) => {
    switch (type) {
      case 'full':
        return 'text-red-600';
      case 'partial':
        return 'text-orange-600';
      case 'prorated':
        return 'text-blue-600';
      case 'custom':
        return 'text-purple-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'calculated':
        return <Badge variant="secondary">Calculated</Badge>;
      case 'processed':
        return <Badge variant="default">Processed</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      case 'pending':
        return <Badge variant="outline">Pending</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex space-x-1 bg-muted rounded-lg p-1">
        <Button
          variant={activeTab === 'calculate' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('calculate')}
          className="flex-1"
        >
          <Calculator className="h-4 w-4 mr-2" />
          Calculate Refund
        </Button>
        <Button
          variant={activeTab === 'history' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('history')}
          className="flex-1"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refund History
        </Button>
      </div>

      {activeTab === 'calculate' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Refund Calculation Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <RefreshCw className="h-5 w-5 mr-2" />
                Refund Calculator
              </CardTitle>
              <CardDescription>
                Calculate refund amounts for subscription cancellations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="refundUserId">User ID</Label>
                <Input
                  id="refundUserId"
                  placeholder="Enter user ID"
                  value={refundForm.userId}
                  onChange={(e) => setRefundForm({...refundForm, userId: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="refundSubscriptionId">Subscription ID</Label>
                <Input
                  id="refundSubscriptionId"
                  placeholder="Enter subscription ID"
                  value={refundForm.subscriptionId}
                  onChange={(e) => setRefundForm({...refundForm, subscriptionId: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="refundType">Refund Type</Label>
                <Select 
                  value={refundForm.refundType} 
                  onValueChange={(value) => setRefundForm({...refundForm, refundType: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select refund type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Full Refund</SelectItem>
                    <SelectItem value="partial">Partial Refund</SelectItem>
                    <SelectItem value="prorated">Prorated Refund</SelectItem>
                    <SelectItem value="custom">Custom Amount</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {refundForm.refundType === 'partial' && (
                <div>
                  <Label htmlFor="partialPercentage">Refund Percentage</Label>
                  <Input
                    id="partialPercentage"
                    type="number"
                    min="0"
                    max="100"
                    placeholder="50"
                    value={refundForm.partialRefundPercentage}
                    onChange={(e) => setRefundForm({...refundForm, partialRefundPercentage: e.target.value})}
                  />
                </div>
              )}

              {refundForm.refundType === 'custom' && (
                <div>
                  <Label htmlFor="customAmount">Custom Refund Amount ($)</Label>
                  <Input
                    id="customAmount"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={refundForm.customRefundAmount}
                    onChange={(e) => setRefundForm({...refundForm, customRefundAmount: e.target.value})}
                  />
                </div>
              )}

              <div>
                <Label htmlFor="refundReason">Refund Reason</Label>
                <Textarea
                  id="refundReason"
                  placeholder="Explain the reason for this refund..."
                  value={refundForm.refundReason}
                  onChange={(e) => setRefundForm({...refundForm, refundReason: e.target.value})}
                />
              </div>

              <Button 
                onClick={calculateRefund} 
                disabled={loading} 
                className="w-full"
              >
                {loading ? 'Calculating...' : 'Calculate Refund'}
              </Button>
            </CardContent>
          </Card>

          {/* Refund Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                Refund Preview
              </CardTitle>
              <CardDescription>
                Review refund calculation before processing
              </CardDescription>
            </CardHeader>
            <CardContent>
              {preview ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Original Amount</Label>
                      <p className="text-lg font-medium">${preview.originalAmount.toFixed(2)}</p>
                    </div>
                    <div>
                      <Label>Refund Amount</Label>
                      <p className={`text-2xl font-bold ${getRefundTypeColor(preview.refundType)}`}>
                        ${preview.refundAmount.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  
                  <div>
                    <Label>Refund Type</Label>
                    <p className="text-sm font-medium capitalize">{preview.refundType} Refund</p>
                  </div>
                  
                  <div>
                    <Label>Invoice ID</Label>
                    <p className="text-sm font-mono">{preview.invoiceId}</p>
                  </div>

                  {preview.refundAmount > 0 && (
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                      <div className="flex items-start">
                        <AlertTriangle className="h-5 w-5 text-orange-600 mr-2 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-orange-800">Refund Warning</p>
                          <p className="text-xs text-orange-600 mt-1">
                            This will process a ${preview.refundAmount.toFixed(2)} refund. This action cannot be undone.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex space-x-2 pt-4">
                    <Button variant="destructive" className="flex-1">
                      <CreditCard className="h-4 w-4 mr-2" />
                      Process Refund
                    </Button>
                    <Button variant="outline" onClick={() => setPreview(null)}>
                      <XCircle className="h-4 w-4 mr-2" />
                      Clear
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <RefreshCw className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Calculate a refund to see preview</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'history' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <RefreshCw className="h-5 w-5 mr-2" />
              Refund History
            </CardTitle>
            <CardDescription>
              View and manage refund calculations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <Label htmlFor="historyUserId">User ID</Label>
              <div className="flex space-x-2">
                <Input
                  id="historyUserId"
                  placeholder="Enter user ID to load refund history"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      loadUserRefunds((e.target as HTMLInputElement).value);
                    }
                  }}
                />
                <Button 
                  onClick={() => {
                    const input = document.getElementById('historyUserId') as HTMLInputElement;
                    loadUserRefunds(input.value);
                  }}
                  disabled={loading}
                >
                  Load
                </Button>
              </div>
            </div>

            {calculations.length > 0 ? (
              <div className="space-y-3">
                {calculations.map((refund) => (
                  <div key={refund.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <RefreshCw className="h-4 w-4 text-orange-600" />
                        <span className="font-medium capitalize">{refund.refundType} Refund</span>
                        {getStatusBadge(refund.refundStatus)}
                      </div>
                      <span className="text-lg font-bold text-red-600">
                        -${parseFloat(refund.refundAmount).toFixed(2)}
                      </span>
                    </div>
                    
                    <div className="text-sm text-muted-foreground mb-2">
                      <p><strong>Reason:</strong> {refund.refundReason}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                      <div>
                        <span className="font-medium">Original Amount:</span> ${parseFloat(refund.originalAmount).toFixed(2)}
                      </div>
                      <div>
                        <span className="font-medium">Invoice:</span> {refund.invoiceId}
                      </div>
                      <div>
                        <span className="font-medium">Calculated:</span> {format(new Date(refund.createdAt), 'PPp')}
                      </div>
                      <div>
                        <span className="font-medium">ID:</span> #{refund.id}
                      </div>
                    </div>

                    {refund.metadata && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        {refund.metadata.partialRefundPercentage && (
                          <span>Percentage: {refund.metadata.partialRefundPercentage}%</span>
                        )}
                        {refund.metadata.customRefundAmount && (
                          <span>Custom Amount: ${refund.metadata.customRefundAmount}</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <RefreshCw className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Enter a user ID to load refund history</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}