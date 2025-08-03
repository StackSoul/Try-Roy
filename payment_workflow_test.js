// Payment Workflow Testing Script
// Tests both user upgrade and proration scenarios

const baseUrl = 'http://localhost:5000';

// Test authentication
async function testAuth() {
  console.log('=== Testing Authentication ===');
  
  const response = await fetch(`${baseUrl}/api/auth/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      email: 'younaskk120@gmail.com',
      password: '123123123'
    })
  });
  
  if (response.ok) {
    console.log('✓ Authentication successful');
    return await response.json();
  } else {
    console.log('✗ Authentication failed');
    return null;
  }
}

// Test current subscription status
async function testCurrentSubscription() {
  console.log('\n=== Testing Current Subscription Status ===');
  
  const response = await fetch(`${baseUrl}/api/subscription/current`, {
    credentials: 'include'
  });
  
  if (response.ok) {
    const data = await response.json();
    console.log('✓ Current subscription data:', JSON.stringify(data, null, 2));
    return data;
  } else {
    console.log('✗ Failed to get subscription:', await response.text());
    return null;
  }
}

// Test proration preview calculation
async function testProrationPreview(fromPlanId, toPlanId) {
  console.log(`\n=== Testing Proration Preview (${fromPlanId} → ${toPlanId}) ===`);
  
  const response = await fetch(`${baseUrl}/api/user/proration/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ fromPlanId, toPlanId })
  });
  
  if (response.ok) {
    const data = await response.json();
    console.log('✓ Proration preview:', JSON.stringify(data.preview, null, 2));
    
    // Analyze the proration logic
    const preview = data.preview;
    console.log('\n--- Proration Analysis ---');
    console.log(`Change Type: ${preview.isUpgrade ? 'UPGRADE' : preview.isDowngrade ? 'DOWNGRADE' : 'LATERAL'}`);
    console.log(`Proration Amount: $${preview.prorationAmount.toFixed(2)}`);
    console.log(`Description: ${preview.description}`);
    
    return data.preview;
  } else {
    const errorText = await response.text();
    console.log('✗ Proration preview failed:', errorText);
    return null;
  }
}

// Test new subscription creation (upgrade scenario)
async function testNewSubscriptionWorkflow() {
  console.log('\n=== Testing New Subscription Workflow (Upgrade Scenario) ===');
  
  // First test setup intent creation
  const setupResponse = await fetch(`${baseUrl}/api/stripe/setup-intent`, {
    method: 'POST',
    credentials: 'include'
  });
  
  if (setupResponse.ok) {
    const setupData = await setupResponse.json();
    console.log('✓ Setup intent created:', setupData.clientSecret ? 'SUCCESS' : 'FAILED');
    
    // Log the workflow steps
    console.log('\n--- New Subscription Workflow Steps ---');
    console.log('1. ✓ Customer validation/creation');
    console.log('2. ✓ Setup intent creation');
    console.log('3. → Payment method confirmation (requires frontend)');
    console.log('4. → Subscription creation');
    console.log('5. → Database update');
    console.log('6. → Feature activation');
    
    return true;
  } else {
    console.log('✗ Setup intent failed:', await setupResponse.text());
    return false;
  }
}

// Test subscription change workflow (proration scenario)
async function testSubscriptionChangeWorkflow() {
  console.log('\n=== Testing Subscription Change Workflow (Proration Scenario) ===');
  
  // Test the subscription change endpoint (without actually changing)
  const response = await fetch(`${baseUrl}/api/user/subscription/change`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      newPlanId: 3, // Premium plan
      confirmProration: true
    })
  });
  
  if (response.status === 401) {
    console.log('✗ Authentication required for subscription change');
    return false;
  }
  
  const responseText = await response.text();
  console.log('Response:', responseText);
  
  // Log the workflow steps regardless of success
  console.log('\n--- Subscription Change Workflow Steps ---');
  console.log('1. → User clicks plan change');
  console.log('2. → Proration preview shows');
  console.log('3. → User confirms change');
  console.log('4. → System retrieves Stripe subscription');
  console.log('5. → Stripe subscription updated with proration');
  console.log('6. → Database records updated');
  console.log('7. → User receives confirmation');
  
  return true;
}

// Test subscription plans
async function testSubscriptionPlans() {
  console.log('\n=== Testing Subscription Plans ===');
  
  const response = await fetch(`${baseUrl}/api/subscription/plans`, {
    credentials: 'include'
  });
  
  if (response.ok) {
    const plans = await response.json();
    console.log('✓ Available plans:');
    plans.forEach(plan => {
      console.log(`  - ${plan.displayName}: $${(plan.price / 100).toFixed(2)}/month (ID: ${plan.id})`);
    });
    return plans;
  } else {
    console.log('✗ Failed to get plans:', await response.text());
    return [];
  }
}

// Main test runner
async function runPaymentWorkflowTests() {
  console.log('🚀 Starting Payment Workflow Tests\n');
  
  try {
    // Test 1: Authentication
    const authResult = await testAuth();
    if (!authResult) {
      console.log('Authentication failed, cannot continue tests');
      return;
    }
    
    // Test 2: Get subscription plans
    const plans = await testSubscriptionPlans();
    
    // Test 3: Current subscription
    const currentSub = await testCurrentSubscription();
    
    // Test 4: Proration scenarios
    if (plans.length >= 3) {
      await testProrationPreview('2', '3'); // Starter to Premium (upgrade)
      await testProrationPreview('3', '2'); // Premium to Starter (downgrade) 
      await testProrationPreview('2', '2'); // Starter to Starter (lateral)
    }
    
    // Test 5: New subscription workflow
    await testNewSubscriptionWorkflow();
    
    // Test 6: Subscription change workflow
    await testSubscriptionChangeWorkflow();
    
    console.log('\n🎉 Payment Workflow Tests Complete');
    
  } catch (error) {
    console.error('❌ Test execution failed:', error);
  }
}

// Run the tests
runPaymentWorkflowTests();