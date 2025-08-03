import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Scale, AlertTriangle, CreditCard, Users, Shield } from "lucide-react";
import Header from "@/components/header";
import Footer from "@/components/footer";

export default function Terms() {


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Header />
      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
              Terms of Service
            </h1>
            <p className="text-xl text-slate-600 max-w-3xl mx-auto">
              These terms govern your use of AudioScribe. By using our service, 
              you agree to these terms and conditions.
            </p>
            <p className="text-sm text-slate-500 mt-4">
              Last updated: January 3, 2025
            </p>
          </div>
        </div>
      </section>

      {/* Key Terms Overview */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
            Key Terms at a Glance
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Scale className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Fair Use</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 text-center">
                  Use our service responsibly and within your subscription limits
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Your Content</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 text-center">
                  You retain ownership of your audio files and transcriptions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <CreditCard className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Billing</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 text-center">
                  Clear subscription plans with monthly or annual billing options
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Detailed Terms */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-12">
            
            {/* Acceptance of Terms */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <FileText className="h-6 w-6 mr-3 text-primary" />
                1. Acceptance of Terms
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-slate-600 mb-4">
                    By accessing and using AudioScribe ("the Service"), you accept and agree to be bound by 
                    the terms and provision of this agreement.
                  </p>
                  <p className="text-slate-600">
                    If you do not agree to abide by the above, please do not use this service. 
                    We reserve the right to update these terms at any time, and your continued use 
                    constitutes acceptance of any changes.
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Description of Service */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                2. Description of Service
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-slate-600 mb-4">
                    Try Roy provides AI-powered learning platform with transcription services that convert audio and video 
                    content to text. Our service includes:
                  </p>
                  <ul className="text-slate-600 space-y-2">
                    <li>• File upload transcription for audio and video files</li>
                    <li>• Real-time speech-to-text conversion</li>
                    <li>• Audio recording and management tools</li>
                    <li>• Transcript sharing and collaboration features</li>
                    <li>• Account management and usage analytics</li>
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* User Accounts */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <Users className="h-6 w-6 mr-3 text-primary" />
                3. User Accounts
              </h2>
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Account Registration</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• You must provide accurate and complete information when creating an account</li>
                      <li>• You are responsible for maintaining the confidentiality of your login credentials</li>
                      <li>• You must be at least 13 years old to use this service</li>
                      <li>• One person may not maintain more than one account</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Account Responsibility</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600">
                      You are fully responsible for all activities that occur under your account. 
                      You agree to notify us immediately of any unauthorized use of your account 
                      or any other breach of security.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Content and Usage */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                4. Content and Acceptable Use
              </h2>
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Your Content</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• You retain ownership of all audio files and content you upload</li>
                      <li>• You grant us permission to process your content to provide transcription services</li>
                      <li>• You must have the right to upload and transcribe any content you submit</li>
                      <li>• You are responsible for ensuring your content complies with applicable laws</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Prohibited Uses</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600 mb-3">You may not use our service to:</p>
                    <ul className="text-slate-600 space-y-2">
                      <li>• Upload content that violates copyright or intellectual property rights</li>
                      <li>• Process illegal, harmful, or offensive content</li>
                      <li>• Attempt to reverse engineer or replicate our transcription technology</li>
                      <li>• Exceed your subscription limits or attempt to circumvent usage restrictions</li>
                      <li>• Use the service for any unlawful purpose</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Subscription and Billing */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <CreditCard className="h-6 w-6 mr-3 text-primary" />
                5. Subscription and Billing
              </h2>
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Subscription Plans</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• Free Plan: Limited monthly transcription minutes</li>
                      <li>• Premium Plan: Increased limits and additional features</li>
                      <li>• Enterprise Plan: Unlimited usage and priority support</li>
                      <li>• Plan limits reset monthly and unused minutes do not roll over</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Payment and Billing</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• Subscription fees are billed in advance on a monthly or annual basis</li>
                      <li>• All fees are non-refundable except as required by law</li>
                      <li>• We may change subscription prices with 30 days notice</li>
                      <li>• Failure to pay may result in account suspension or termination</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Cancellation and Refunds</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• You may cancel your subscription at any time from your account settings</li>
                      <li>• Cancellation takes effect at the end of your current billing period</li>
                      <li>• You will retain access to paid features until the end of your billing period</li>
                      <li>• Refunds are only provided in cases of billing errors or technical issues</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Service Availability */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <AlertTriangle className="h-6 w-6 mr-3 text-primary" />
                6. Service Availability and Limitations
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Service Availability</h3>
                      <p className="text-slate-600">
                        We strive to maintain 99.9% uptime, but cannot guarantee uninterrupted service. 
                        We may perform maintenance that temporarily affects service availability.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Transcription Accuracy</h3>
                      <p className="text-slate-600">
                        While our AI provides high-quality transcriptions, accuracy may vary based on 
                        audio quality, accents, and content complexity. We do not guarantee 100% accuracy.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Data Retention</h3>
                      <p className="text-slate-600">
                        Audio files are automatically deleted after 30 days. Transcripts are retained 
                        according to your account settings. We are not responsible for data loss.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Limitation of Liability */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                7. Limitation of Liability
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-slate-600 mb-4">
                    Try Roy shall not be liable for any direct, indirect, incidental, special, 
                    consequential, or punitive damages, including but not limited to:
                  </p>
                  <ul className="text-slate-600 space-y-2">
                    <li>• Loss of data or transcription content</li>
                    <li>• Business interruption or lost profits</li>
                    <li>• Inaccurate transcriptions or translation errors</li>
                    <li>• Unauthorized access to your account</li>
                  </ul>
                  <p className="text-slate-600 mt-4">
                    Our total liability shall not exceed the amount you paid for the service 
                    in the 12 months preceding the claim.
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Termination */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                8. Termination
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-slate-600 mb-4">
                    We may terminate or suspend your account at any time for violations of these terms 
                    or for any other reason. Upon termination:
                  </p>
                  <ul className="text-slate-600 space-y-2">
                    <li>• Your access to the service will be immediately revoked</li>
                    <li>• Your data may be deleted according to our data retention policy</li>
                    <li>• You remain liable for any outstanding fees</li>
                    <li>• These terms shall survive termination where applicable</li>
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* Governing Law */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                9. Governing Law and Disputes
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-slate-600">
                    These terms shall be governed by and construed in accordance with the laws of 
                    the State of California, United States. Any disputes arising from these terms 
                    or your use of the service shall be resolved through binding arbitration in 
                    San Francisco, California.
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Contact Information */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                10. Contact Information
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-slate-600 mb-4">
                    If you have questions about these terms of service, please contact us:
                  </p>
                  <div className="space-y-2 text-slate-600">
                    <p><strong>Email:</strong> legal@tryroy.com</p>
                    <p><strong>Address:</strong> Try Roy Inc., 123 Innovation Drive, San Francisco, CA 94105</p>
                    <p><strong>Phone:</strong> +1 (555) 123-4567</p>
                  </div>
                </CardContent>
              </Card>
            </div>

          </div>
        </div>
      </section>
      
      <Footer />
    </div>
  );
}