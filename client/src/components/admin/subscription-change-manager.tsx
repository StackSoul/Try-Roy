import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  ArrowUpDown, 
  Calendar, 
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  User
} from 'lucide-react';
import { format } from 'date-fns';

interface SubscriptionChangeRequest {
  id: number;
  userId: number;
  currentPlanId: number;
  requestedPlanId: number;
  changeType: string;
  status: string;
  scheduledFor?: string;
  createdAt: string;
  metadata?: {
    requestedBy?: number;
    reason?: string;
    requiresApproval?: boolean;
  };
}

export default function SubscriptionChangeManager() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<SubscriptionChangeRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'create' | 'requests'>('create');

  // Change request form state
  const [changeForm, setChangeForm] = useState({
    userId: '',
    currentPlanId: '',
    newPlanId: '',
    changeType: 'upgrade',
    reason: '',
    scheduledFor: '',
    requiresApproval: true
  });

  const createChangeRequest = async () => {
    try {
      if (!changeForm.userId || !changeForm.currentPlanId || !changeForm.newPlanId) {
        toast({
          title: "Missing Information",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      setLoading(true);
      const requestBody: any = {
        userId: parseInt(changeForm.userId),
        currentPlanId: changeForm.currentPlanId,
        newPlanId: changeForm.newPlanId,
        changeType: changeForm.changeType,
        reason: changeForm.reason,
        requiresApproval: changeForm.requiresApproval
      };

      if (changeForm.scheduledFor) {
        requestBody.scheduledFor = new Date(changeForm.scheduledFor).toISOString();
      }

      await apiRequest('/api/admin/subscription-changes', {
        method: 'POST',
        body: JSON.stringify(requestBody)
      });

      toast({
        title: "Request Created",
        description: "Subscription change request created successfully",
        variant: "default"
      });

      // Reset form
      setChangeForm({
        userId: '',
        currentPlanId: '',
        newPlanId: '',
        changeType: 'upgrade',
        reason: '',
        scheduledFor: '',
        requiresApproval: true
      });

    } catch (error: any) {
      console.error('Error creating change request:', error);
      toast({
        title: "Request Failed",
        description: error.message || "Failed to create change request",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadUserRequests = async (userId: string) => {
    try {
      if (!userId) return;
      
      setLoading(true);
      const response = await apiRequest(`/api/admin/subscription-changes/${userId}`, {
        method: 'GET'
      });
      
      setRequests(response.changeRequests || []);
    } catch (error) {
      console.error('Error loading change requests:', error);
      toast({
        title: "Error",
        description: "Failed to load change requests",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const approveRequest = async (requestId: number) => {
    try {
      setLoading(true);
      await apiRequest(`/api/admin/subscription-changes/${requestId}/approve`, {
        method: 'POST'
      });

      toast({
        title: "Request Approved",
        description: "Subscription change request approved successfully",
        variant: "default"
      });

      // Reload requests to show updated status
      const currentUserId = requests.find(r => r.id === requestId)?.userId;
      if (currentUserId) {
        await loadUserRequests(currentUserId.toString());
      }

    } catch (error: any) {
      console.error('Error approving request:', error);
      toast({
        title: "Approval Failed",
        description: error.message || "Failed to approve request",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getChangeTypeIcon = (type: string) => {
    switch (type) {
      case 'upgrade':
        return <ArrowUpDown className="h-4 w-4 text-green-600 rotate-180" />;
      case 'downgrade':
        return <ArrowUpDown className="h-4 w-4 text-red-600" />;
      case 'lateral':
        return <ArrowUpDown className="h-4 w-4 text-blue-600 rotate-90" />;
      default:
        return <ArrowUpDown className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline">Pending</Badge>;
      case 'approved':
        return <Badge variant="default">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'completed':
        return <Badge variant="secondary">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex space-x-1 bg-muted rounded-lg p-1">
        <Button
          variant={activeTab === 'create' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('create')}
          className="flex-1"
        >
          <ArrowUpDown className="h-4 w-4 mr-2" />
          Create Request
        </Button>
        <Button
          variant={activeTab === 'requests' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('requests')}
          className="flex-1"
        >
          <Clock className="h-4 w-4 mr-2" />
          View Requests
        </Button>
      </div>

      {activeTab === 'create' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <ArrowUpDown className="h-5 w-5 mr-2" />
              Create Subscription Change Request
            </CardTitle>
            <CardDescription>
              Request subscription plan changes with approval workflow
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="changeUserId">User ID</Label>
                <Input
                  id="changeUserId"
                  placeholder="Enter user ID"
                  value={changeForm.userId}
                  onChange={(e) => setChangeForm({...changeForm, userId: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="changeType">Change Type</Label>
                <Select 
                  value={changeForm.changeType} 
                  onValueChange={(value) => setChangeForm({...changeForm, changeType: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select change type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upgrade">Upgrade</SelectItem>
                    <SelectItem value="downgrade">Downgrade</SelectItem>
                    <SelectItem value="lateral">Lateral Move</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="currentPlan">Current Plan ID</Label>
                <Input
                  id="currentPlan"
                  placeholder="price_..."
                  value={changeForm.currentPlanId}
                  onChange={(e) => setChangeForm({...changeForm, currentPlanId: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="newPlan">New Plan ID</Label>
                <Input
                  id="newPlan"
                  placeholder="price_..."
                  value={changeForm.newPlanId}
                  onChange={(e) => setChangeForm({...changeForm, newPlanId: e.target.value})}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="scheduledFor">Scheduled Date (Optional)</Label>
              <Input
                id="scheduledFor"
                type="datetime-local"
                value={changeForm.scheduledFor}
                onChange={(e) => setChangeForm({...changeForm, scheduledFor: e.target.value})}
              />
            </div>

            <div>
              <Label htmlFor="changeReason">Reason for Change</Label>
              <Textarea
                id="changeReason"
                placeholder="Explain the reason for this subscription change..."
                value={changeForm.reason}
                onChange={(e) => setChangeForm({...changeForm, reason: e.target.value})}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="requiresApproval"
                checked={changeForm.requiresApproval}
                onCheckedChange={(checked) => setChangeForm({...changeForm, requiresApproval: checked as boolean})}
              />
              <Label htmlFor="requiresApproval">Requires Approval</Label>
            </div>

            <Button 
              onClick={createChangeRequest} 
              disabled={loading} 
              className="w-full"
            >
              {loading ? 'Creating...' : 'Create Change Request'}
            </Button>
          </CardContent>
        </Card>
      )}

      {activeTab === 'requests' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Clock className="h-5 w-5 mr-2" />
              Subscription Change Requests
            </CardTitle>
            <CardDescription>
              View and approve subscription change requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <Label htmlFor="requestsUserId">User ID</Label>
              <div className="flex space-x-2">
                <Input
                  id="requestsUserId"
                  placeholder="Enter user ID to load change requests"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      loadUserRequests((e.target as HTMLInputElement).value);
                    }
                  }}
                />
                <Button 
                  onClick={() => {
                    const input = document.getElementById('requestsUserId') as HTMLInputElement;
                    loadUserRequests(input.value);
                  }}
                  disabled={loading}
                >
                  Load
                </Button>
              </div>
            </div>

            {requests.length > 0 ? (
              <div className="space-y-4">
                {requests.map((request) => (
                  <div key={request.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        {getChangeTypeIcon(request.changeType)}
                        <span className="font-medium capitalize">{request.changeType}</span>
                        {getStatusBadge(request.status)}
                      </div>
                      <span className="text-sm text-muted-foreground">
                        #{request.id}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <Label className="text-xs text-muted-foreground">Current Plan</Label>
                        <p className="text-sm font-mono">{request.currentPlanId}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Requested Plan</Label>
                        <p className="text-sm font-mono">{request.requestedPlanId}</p>
                      </div>
                    </div>

                    {request.metadata?.reason && (
                      <div className="mb-3">
                        <Label className="text-xs text-muted-foreground">Reason</Label>
                        <p className="text-sm">{request.metadata.reason}</p>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground mb-3">
                      <div>
                        <span className="font-medium">User ID:</span> {request.userId}
                      </div>
                      <div>
                        <span className="font-medium">Created:</span> {format(new Date(request.createdAt), 'PPp')}
                      </div>
                      {request.scheduledFor && (
                        <div className="col-span-2">
                          <span className="font-medium">Scheduled:</span> {format(new Date(request.scheduledFor), 'PPp')}
                        </div>
                      )}
                    </div>

                    {request.status === 'pending' && (
                      <div className="flex space-x-2 pt-2">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => approveRequest(request.id)}
                          disabled={loading}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={loading}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    )}

                    {request.metadata?.requiresApproval && request.status === 'pending' && (
                      <div className="mt-2">
                        <div className="flex items-center text-xs text-orange-600">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Requires approval before processing
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <ArrowUpDown className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Enter a user ID to load subscription change requests</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}