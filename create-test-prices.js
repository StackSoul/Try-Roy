import Stripe from 'stripe';

// Initialize Stripe with test secret key
const stripe = new Stripe(process.env.STRIPE_TEST_SECRET_KEY, {
  apiVersion: '2025-06-30.basil',
});

async function createTestPrices() {
  try {
    console.log('Creating test prices...');

    // Create Starter Plan Product and Price
    const starterProduct = await stripe.products.create({
      name: 'Starter Pack',
      description: 'Perfect for individuals and small teams getting started with AI-powered transcription and learning tools',
      metadata: {
        plan_type: 'starter',
        features: 'speech_to_text,file_transcription,audio_recordings,learning_platform,content_library,ai_chat,quiz_generation,flashcard_generation,notes_generation'
      }
    });

    const starterPrice = await stripe.prices.create({
      product: starterProduct.id,
      unit_amount: 999, // $9.99
      currency: 'usd',
      recurring: {
        interval: 'month',
      },
      metadata: {
        plan_name: 'starter',
        token_limit: '3000000',
        transcription_hours: '10'
      }
    });

    // Create Premium Plan Product and Price
    const premiumProduct = await stripe.products.create({
      name: 'Premium',
      description: 'For power users and teams who need advanced features and higher usage limits',
      metadata: {
        plan_type: 'premium',
        features: 'speech_to_text,file_transcription,audio_recordings,learning_platform,content_library,ai_chat,quiz_generation,flashcard_generation,notes_generation,priority_support'
      }
    });

    const premiumPrice = await stripe.prices.create({
      product: premiumProduct.id,
      unit_amount: 2499, // $24.99
      currency: 'usd',
      recurring: {
        interval: 'month',
      },
      metadata: {
        plan_name: 'premium',
        token_limit: '10000000',
        transcription_hours: '40'
      }
    });

    console.log('✅ Test prices created successfully!');
    console.log('');
    console.log('📋 Test Price IDs:');
    console.log(`Starter: ${starterPrice.id}`);
    console.log(`Premium: ${premiumPrice.id}`);
    console.log('');
    console.log('🔄 Update your database with these test price IDs:');
    console.log(`UPDATE subscription_plans SET stripe_price_id = '${starterPrice.id}' WHERE name = 'starter';`);
    console.log(`UPDATE subscription_plans SET stripe_price_id = '${premiumPrice.id}' WHERE name = 'premium';`);
    console.log('');
    console.log('💳 Test Cards:');
    console.log('Success: 4242 4242 4242 4242');
    console.log('Declined: 4000 0000 0000 0002');
    console.log('Expired: 4000 0000 0000 0069');
    console.log('Any future date & any CVC');

    return {
      starterPriceId: starterPrice.id,
      premiumPriceId: premiumPrice.id
    };

  } catch (error) {
    console.error('❌ Error creating test prices:', error);
    throw error;
  }
}

// Run the function
createTestPrices()
  .then(result => {
    console.log('\n🎉 Setup complete! You can now test payments safely.');
    process.exit(0);
  })
  .catch(error => {
    console.error('Setup failed:', error);
    process.exit(1);
  });