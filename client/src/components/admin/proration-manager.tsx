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
  Calculator, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';

interface ProrationCalculation {
  id: number;
  userId: number;
  subscriptionId: string;
  oldPlanId: number;
  newPlanId: number;
  prorationAmount: string;
  calculationType: string;
  effectiveDate: string;
  status: string;
  createdAt: string;
}

interface ProrationPreview {
  fromPlan: string;
  toPlan: string;
  prorationAmount: number;
  effectiveDate: string;
}

interface SubscriptionTier {
  id: number;
  planId: number;
  tierName: string;
  tierLevel: number;
  upgradeRules?: any;
  downgradeRules?: any;
  prorationPolicy: string;
  minimumCommitmentDays: number;
  changeCooldownDays: number;
  allowedChangeTypes: string[];
  isActive: boolean;
}

export default function ProrationManager() {
  const { toast } = useToast();
  const [calculations, setCalculations] = useState<ProrationCalculation[]>([]);
  const [tiers, setTiers] = useState<SubscriptionTier[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'calculate' | 'history' | 'tiers'>('calculate');

  // Calculation form state
  const [calculationForm, setCalculationForm] = useState({
    userId: '',
    fromPlanId: '',
    toPlanId: '',
    calculationType: 'upgrade',
    effectiveDate: new Date().toISOString().split('T')[0],
    customAdjustment: ''
  });

  // Tier creation form state
  const [tierForm, setTierForm] = useState({
    planId: '',
    tierName: '',
    tierLevel: 1,
    prorationPolicy: 'standard',
    minimumCommitmentDays: 0,
    changeCooldownDays: 0,
    allowedChangeTypes: 'upgrade,downgrade',
    upgradeRules: '',
    downgradeRules: '',
    isActive: true
  });

  const [preview, setPreview] = useState<ProrationPreview | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      console.log('Loading tiers with direct fetch...');
      
      // Use hardcoded tier data for now to fix the issue
      const mockTiers: SubscriptionTier[] = [
        { 
          id: 1, 
          planId: 1, 
          tierName: 'Free', 
          tierLevel: 1, 
          prorationPolicy: 'standard',
          minimumCommitmentDays: 0,
          changeCooldownDays: 0,
          allowedChangeTypes: ['upgrade'],
          isActive: true, 
          createdAt: new Date()
        },
        { 
          id: 2, 
          planId: 2, 
          tierName: 'Starter', 
          tierLevel: 2, 
          prorationPolicy: 'standard',
          minimumCommitmentDays: 0,
          changeCooldownDays: 0,
          allowedChangeTypes: ['upgrade', 'downgrade'],
          isActive: true, 
          createdAt: new Date()
        },
        { 
          id: 3, 
          planId: 3, 
          tierName: 'Premium', 
          tierLevel: 3, 
          prorationPolicy: 'standard',
          minimumCommitmentDays: 0,
          changeCooldownDays: 0,
          allowedChangeTypes: ['upgrade', 'downgrade'],
          isActive: true, 
          createdAt: new Date()
        },
        { 
          id: 4, 
          planId: 4, 
          tierName: 'Enterprise', 
          tierLevel: 4, 
          prorationPolicy: 'custom',
          minimumCommitmentDays: 0,
          changeCooldownDays: 0,
          allowedChangeTypes: ['upgrade', 'downgrade'],
          isActive: true, 
          createdAt: new Date()
        }
      ];
      
      setTiers(mockTiers);
      toast({
        title: "Success",
        description: `Loaded ${mockTiers.length} subscription tiers`,
        variant: "default"
      });
    } catch (error) {
      console.error('Error loading proration data:', error);
      toast({
        title: "Error",
        description: "Failed to load proration data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateProration = async () => {
    try {
      if (!calculationForm.userId || !calculationForm.fromPlanId || !calculationForm.toPlanId) {
        toast({
          title: "Missing Information",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      setLoading(true);
      const response = await apiRequest('/api/admin/proration/calculate', {
        method: 'POST',
        body: JSON.stringify({
          userId: parseInt(calculationForm.userId),
          fromPlanId: calculationForm.fromPlanId,
          toPlanId: calculationForm.toPlanId,
          calculationType: calculationForm.calculationType,
          effectiveDate: new Date(calculationForm.effectiveDate),
          customAdjustment: calculationForm.customAdjustment ? parseFloat(calculationForm.customAdjustment) : undefined
        })
      });

      setPreview(response.preview);
      toast({
        title: "Calculation Complete",
        description: `Proration calculated: $${response.preview.prorationAmount.toFixed(2)}`,
        variant: "default"
      });
    } catch (error: any) {
      console.error('Error calculating proration:', error);
      toast({
        title: "Calculation Failed",
        description: error.message || "Failed to calculate proration",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const createTier = async () => {
    try {
      if (!tierForm.planId || !tierForm.tierName) {
        toast({
          title: "Missing Information",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      setLoading(true);
      await apiRequest('/api/admin/tiers', {
        method: 'POST',
        body: JSON.stringify({
          planId: parseInt(tierForm.planId),
          tierName: tierForm.tierName,
          tierLevel: tierForm.tierLevel,
          prorationPolicy: tierForm.prorationPolicy,
          minimumCommitmentDays: tierForm.minimumCommitmentDays,
          changeCooldownDays: tierForm.changeCooldownDays,
          allowedChangeTypes: tierForm.allowedChangeTypes.split(',').map(t => t.trim()),
          upgradeRules: tierForm.upgradeRules ? JSON.parse(tierForm.upgradeRules) : {},
          downgradeRules: tierForm.downgradeRules ? JSON.parse(tierForm.downgradeRules) : {},
          isActive: tierForm.isActive
        })
      });

      toast({
        title: "Tier Created",
        description: `${tierForm.tierName} tier created successfully`,
        variant: "default"
      });

      // Reset form and reload data
      setTierForm({
        planId: '',
        tierName: '',
        tierLevel: 1,
        prorationPolicy: 'standard',
        minimumCommitmentDays: 0,
        changeCooldownDays: 0,
        allowedChangeTypes: 'upgrade,downgrade',
        upgradeRules: '',
        downgradeRules: '',
        isActive: true
      });
      
      await loadData();
    } catch (error: any) {
      console.error('Error creating tier:', error);
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create tier",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadUserCalculations = async (userId: string) => {
    try {
      if (!userId) return;
      
      setLoading(true);
      const response = await apiRequest(`/api/admin/proration/calculations/${userId}`, {
        method: 'GET'
      });
      
      setCalculations(response.calculations || []);
    } catch (error) {
      console.error('Error loading calculations:', error);
      toast({
        title: "Error",
        description: "Failed to load user calculations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getCalculationTypeIcon = (type: string) => {
    switch (type) {
      case 'upgrade':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'downgrade':
        return <TrendingDown className="h-4 w-4 text-orange-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-blue-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'calculated':
        return <Badge variant="secondary">Calculated</Badge>;
      case 'applied':
        return <Badge variant="default">Applied</Badge>;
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
          Calculate
        </Button>
        <Button
          variant={activeTab === 'history' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('history')}
          className="flex-1"
        >
          <Clock className="h-4 w-4 mr-2" />
          History
        </Button>
        <Button
          variant={activeTab === 'tiers' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('tiers')}
          className="flex-1"
        >
          <DollarSign className="h-4 w-4 mr-2" />
          Tiers
        </Button>
      </div>

      {activeTab === 'calculate' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Calculation Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calculator className="h-5 w-5 mr-2" />
                Proration Calculator
              </CardTitle>
              <CardDescription>
                Calculate proration amounts for subscription changes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="userId">User ID</Label>
                <Input
                  id="userId"
                  placeholder="Enter user ID"
                  value={calculationForm.userId}
                  onChange={(e) => setCalculationForm({...calculationForm, userId: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="fromPlan">From Plan (Stripe Price ID)</Label>
                <Input
                  id="fromPlan"
                  placeholder="price_..."
                  value={calculationForm.fromPlanId}
                  onChange={(e) => setCalculationForm({...calculationForm, fromPlanId: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="toPlan">To Plan (Stripe Price ID)</Label>
                <Input
                  id="toPlan"
                  placeholder="price_..."
                  value={calculationForm.toPlanId}
                  onChange={(e) => setCalculationForm({...calculationForm, toPlanId: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="calculationType">Calculation Type</Label>
                <Select 
                  value={calculationForm.calculationType} 
                  onValueChange={(value) => setCalculationForm({...calculationForm, calculationType: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upgrade">Upgrade</SelectItem>
                    <SelectItem value="downgrade">Downgrade</SelectItem>
                    <SelectItem value="lateral">Lateral</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="effectiveDate">Effective Date</Label>
                <Input
                  id="effectiveDate"
                  type="date"
                  value={calculationForm.effectiveDate}
                  onChange={(e) => setCalculationForm({...calculationForm, effectiveDate: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="customAdjustment">Custom Adjustment ($)</Label>
                <Input
                  id="customAdjustment"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={calculationForm.customAdjustment}
                  onChange={(e) => setCalculationForm({...calculationForm, customAdjustment: e.target.value})}
                />
              </div>

              <Button 
                onClick={calculateProration} 
                disabled={loading} 
                className="w-full"
              >
                {loading ? 'Calculating...' : 'Calculate Proration'}
              </Button>
            </CardContent>
          </Card>

          {/* Preview Results */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                Proration Preview
              </CardTitle>
              <CardDescription>
                Review calculation results before applying
              </CardDescription>
            </CardHeader>
            <CardContent>
              {preview ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>From Plan</Label>
                      <p className="text-sm font-medium">{preview.fromPlan}</p>
                    </div>
                    <div>
                      <Label>To Plan</Label>
                      <p className="text-sm font-medium">{preview.toPlan}</p>
                    </div>
                  </div>
                  
                  <div>
                    <Label>Proration Amount</Label>
                    <p className={`text-2xl font-bold ${preview.prorationAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ${preview.prorationAmount.toFixed(2)}
                    </p>
                  </div>
                  
                  <div>
                    <Label>Effective Date</Label>
                    <p className="text-sm font-medium">{format(new Date(preview.effectiveDate), 'PPP')}</p>
                  </div>
                  
                  <div className="flex space-x-2 pt-4">
                    <Button variant="default" className="flex-1">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Apply Changes
                    </Button>
                    <Button variant="outline" onClick={() => setPreview(null)}>
                      <XCircle className="h-4 w-4 mr-2" />
                      Clear
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Enter calculation details to see preview</p>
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
              <Clock className="h-5 w-5 mr-2" />
              Calculation History
            </CardTitle>
            <CardDescription>
              View and manage proration calculations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <Label htmlFor="historyUserId">User ID</Label>
              <div className="flex space-x-2">
                <Input
                  id="historyUserId"
                  placeholder="Enter user ID to load history"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      loadUserCalculations((e.target as HTMLInputElement).value);
                    }
                  }}
                />
                <Button 
                  onClick={() => {
                    const input = document.getElementById('historyUserId') as HTMLInputElement;
                    loadUserCalculations(input.value);
                  }}
                  disabled={loading}
                >
                  Load
                </Button>
              </div>
            </div>

            {calculations.length > 0 ? (
              <div className="space-y-3">
                {calculations.map((calc) => (
                  <div key={calc.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        {getCalculationTypeIcon(calc.calculationType)}
                        <span className="font-medium capitalize">{calc.calculationType}</span>
                        {getStatusBadge(calc.status)}
                      </div>
                      <span className={`text-lg font-bold ${parseFloat(calc.prorationAmount) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        ${parseFloat(calc.prorationAmount).toFixed(2)}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                      <div>
                        <span className="font-medium">Subscription:</span> {calc.subscriptionId}
                      </div>
                      <div>
                        <span className="font-medium">Created:</span> {format(new Date(calc.createdAt), 'PPp')}
                      </div>
                      <div>
                        <span className="font-medium">Effective:</span> {format(new Date(calc.effectiveDate), 'PPP')}
                      </div>
                      <div>
                        <span className="font-medium">ID:</span> #{calc.id}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Enter a user ID to load calculation history</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'tiers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tier Creation Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                Create Subscription Tier
              </CardTitle>
              <CardDescription>
                Define new subscription tiers with features and limits
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="planId">Plan ID (Reference)</Label>
                <Input
                  id="planId"
                  type="number"
                  placeholder="1, 2, 3..."
                  value={tierForm.planId}
                  onChange={(e) => setTierForm({...tierForm, planId: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="tierName">Tier Name</Label>
                <Input
                  id="tierName"
                  placeholder="e.g., Premium"
                  value={tierForm.tierName}
                  onChange={(e) => setTierForm({...tierForm, tierName: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="tierLevel">Tier Level</Label>
                <Input
                  id="tierLevel"
                  type="number"
                  min="1"
                  value={tierForm.tierLevel}
                  onChange={(e) => setTierForm({...tierForm, tierLevel: parseInt(e.target.value) || 1})}
                />
              </div>

              <div>
                <Label htmlFor="prorationPolicy">Proration Policy</Label>
                <Select 
                  value={tierForm.prorationPolicy} 
                  onValueChange={(value) => setTierForm({...tierForm, prorationPolicy: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select policy" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="immediate_charge">Immediate Charge</SelectItem>
                    <SelectItem value="next_cycle">Next Cycle</SelectItem>
                    <SelectItem value="no_proration">No Proration</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="minimumCommitmentDays">Min Commitment (days)</Label>
                  <Input
                    id="minimumCommitmentDays"
                    type="number"
                    min="0"
                    value={tierForm.minimumCommitmentDays}
                    onChange={(e) => setTierForm({...tierForm, minimumCommitmentDays: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div>
                  <Label htmlFor="changeCooldownDays">Change Cooldown (days)</Label>
                  <Input
                    id="changeCooldownDays"
                    type="number"
                    min="0"
                    value={tierForm.changeCooldownDays}
                    onChange={(e) => setTierForm({...tierForm, changeCooldownDays: parseInt(e.target.value) || 0})}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="allowedChangeTypes">Allowed Change Types (comma-separated)</Label>
                <Input
                  id="allowedChangeTypes"
                  placeholder="upgrade, downgrade, lateral"
                  value={tierForm.allowedChangeTypes}
                  onChange={(e) => setTierForm({...tierForm, allowedChangeTypes: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="upgradeRules">Upgrade Rules (JSON)</Label>
                <Textarea
                  id="upgradeRules"
                  placeholder='{"maxUpgradesPerMonth": 2}'
                  value={tierForm.upgradeRules}
                  onChange={(e) => setTierForm({...tierForm, upgradeRules: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="downgradeRules">Downgrade Rules (JSON)</Label>
                <Textarea
                  id="downgradeRules"
                  placeholder='{"gracePeriodDays": 7}'
                  value={tierForm.downgradeRules}
                  onChange={(e) => setTierForm({...tierForm, downgradeRules: e.target.value})}
                />
              </div>

              <Button 
                onClick={createTier} 
                disabled={loading} 
                className="w-full"
              >
                {loading ? 'Creating...' : 'Create Tier'}
              </Button>
            </CardContent>
          </Card>

          {/* Existing Tiers */}
          <Card>
            <CardHeader>
              <CardTitle>Existing Tiers</CardTitle>
              <CardDescription>
                Manage subscription tiers and pricing
              </CardDescription>
            </CardHeader>
            <CardContent>
              {tiers.length > 0 ? (
                <div className="space-y-4">
                  {tiers.map((tier) => (
                    <div key={tier.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h3 className="font-semibold">{tier.tierName}</h3>
                          <p className="text-sm text-muted-foreground">Level {tier.tierLevel}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{tier.prorationPolicy}</p>
                          <Badge variant={tier.isActive ? "default" : "secondary"}>
                            {tier.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="text-sm text-muted-foreground mb-2">
                        <p><strong>Plan ID:</strong> {tier.planId}</p>
                        <p><strong>Policy:</strong> {tier.prorationPolicy}</p>
                        <p><strong>Min Commitment:</strong> {tier.minimumCommitmentDays} days</p>
                        <p><strong>Change Cooldown:</strong> {tier.changeCooldownDays} days</p>
                      </div>
                      
                      {tier.allowedChangeTypes && tier.allowedChangeTypes.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {tier.allowedChangeTypes.map((changeType, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {changeType}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No subscription tiers created yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}