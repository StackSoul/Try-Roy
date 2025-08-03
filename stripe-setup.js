import Stripe from 'stripe';

// Initialize Stripe with your test secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function createTestProducts() {
  try {
    console.log('Creating test products and prices...');
    
    // Create Starter product
    const starterProduct = await stripe.products.create({
      name: 'Starter Pack',
      description: '3M tokens + 10 hours transcription',
      metadata: {
        plan: 'starter',
        tokens: '3000000',
        transcription_hours: '10'
      }
    });
    
    const starterPrice = await stripe.prices.create({
      product: starterProduct.id,
      unit_amount: 999, // $9.99
      currency: 'usd',
      recurring: {
        interval: 'month'
      }
    });
    
    console.log('Starter Price ID:', starterPrice.id);
    
    // Create Premium product
    const premiumProduct = await stripe.products.create({
      name: 'Premium',
      description: '10M tokens + 40 hours transcription',
      metadata: {
        plan: 'premium',
        tokens: '10000000',
        transcription_hours: '40'
      }
    });
    
    const premiumPrice = await stripe.prices.create({
      product: premiumProduct.id,
      unit_amount: 2499, // $24.99
      currency: 'usd',
      recurring: {
        interval: 'month'
      }
    });
    
    console.log('Premium Price ID:', premiumPrice.id);
    
    return {
      starter: starterPrice.id,
      premium: premiumPrice.id
    };
    
  } catch (error) {
    console.error('Error creating test products:', error);
    throw error;
  }
}

// Export for use in other files
export { createTestProducts };

// Run if called directly
createTestProducts().then((prices) => {
  console.log('Test products created successfully:', prices);
}).catch(console.error);