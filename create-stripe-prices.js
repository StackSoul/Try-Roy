import Stripe from 'stripe';

// This script creates Stripe products and prices for both test and production
async function createStripeProducts(apiKey, environment = 'test') {
  const stripe = new Stripe(apiKey);
  
  console.log(`Creating ${environment} products...`);
  
  const products = [
    {
      name: 'starter',
      displayName: 'Starter Pack',
      price: 999, // $9.99 in cents
      description: '3M tokens + 10 hours transcription',
      features: ['3,000,000 AI tokens', '10 hours transcription', 'Learning platform', 'Quiz & flashcard generation']
    },
    {
      name: 'premium',
      displayName: 'Premium',
      price: 2499, // $24.99 in cents  
      description: '10M tokens + 40 hours transcription',
      features: ['10,000,000 AI tokens', '40 hours transcription', 'Priority support', 'Advanced analytics']
    }
  ];
  
  const createdPrices = {};
  
  for (const productData of products) {
    try {
      // Create product
      const product = await stripe.products.create({
        name: productData.displayName,
        description: productData.description,
        metadata: {
          plan: productData.name,
          environment: environment
        }
      });
      
      // Create price
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: productData.price,
        currency: 'usd',
        recurring: {
          interval: 'month'
        },
        metadata: {
          plan: productData.name,
          environment: environment
        }
      });
      
      createdPrices[productData.name] = price.id;
      console.log(`✅ ${productData.displayName}: ${price.id}`);
      
    } catch (error) {
      console.error(`❌ Error creating ${productData.displayName}:`, error.message);
    }
  }
  
  return createdPrices;
}

// Generate SQL update script
function generateUpdateSQL(prices, environment) {
  console.log(`\n-- SQL to update ${environment} database:`);
  console.log(`UPDATE subscription_plans SET stripe_price_id = CASE`);
  
  Object.entries(prices).forEach(([plan, priceId]) => {
    console.log(`  WHEN name = '${plan}' THEN '${priceId}'`);
  });
  
  console.log(`  ELSE stripe_price_id`);
  console.log(`END`);
  console.log(`WHERE name IN (${Object.keys(prices).map(k => `'${k}'`).join(', ')});`);
}

// Usage examples:
export { createStripeProducts, generateUpdateSQL };

// Run if called directly
if (process.argv.length > 2) {
  const apiKey = process.argv[2];
  const environment = process.argv[3] || 'test';
  
  createStripeProducts(apiKey, environment).then(prices => {
    console.log(`\n${environment.toUpperCase()} PRICES CREATED:`);
    console.log(prices);
    generateUpdateSQL(prices, environment);
  });
}