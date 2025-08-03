import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Lock, Eye, Database, UserCheck, FileX } from "lucide-react";
import Header from "@/components/header";
import Footer from "@/components/footer";
export default function Privacy() {


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Header />
      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
              Privacy Policy
            </h1>
            <p className="text-xl text-slate-600 max-w-3xl mx-auto">
              Your privacy is important to us. This policy explains how we collect, 
              use, and protect your personal information when you use AudioScribe.
            </p>
            <p className="text-sm text-slate-500 mt-4">
              Last updated: January 3, 2025
            </p>
          </div>
        </div>
      </section>

      {/* Privacy Principles */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
            Our Privacy Principles
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Data Protection</CardTitle>
                <CardDescription>
                  We use industry-standard encryption and security measures to protect your data
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Eye className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Transparency</CardTitle>
                <CardDescription>
                  We're clear about what data we collect and how we use it
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <UserCheck className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Your Control</CardTitle>
                <CardDescription>
                  You have full control over your data and can delete it at any time
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Detailed Policy */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-12">

            {/* Information We Collect */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <Database className="h-6 w-6 mr-3 text-primary" />
                Information We Collect
              </h2>
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Account Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• Name and email address when you create an account</li>
                      <li>• Subscription and billing information</li>
                      <li>• Authentication credentials (securely hashed passwords)</li>
                      <li>• Usage statistics and transcription history</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Audio and Content Data</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• Audio and video files you upload for transcription</li>
                      <li>• Generated transcripts and text content</li>
                      <li>• Audio recordings made through our platform</li>
                      <li>• Metadata such as file names, duration, and upload timestamps</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Technical Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• IP address and browser information</li>
                      <li>• Device type and operating system</li>
                      <li>• Usage patterns and feature interactions</li>
                      <li>• Error logs and performance metrics</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* How We Use Information */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <Lock className="h-6 w-6 mr-3 text-primary" />
                How We Use Your Information
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Service Delivery</h3>
                      <p className="text-slate-600">
                        We use your audio files and content solely to provide transcription services. 
                        Your files are processed through our AI systems and then securely stored or deleted 
                        according to your preferences.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Account Management</h3>
                      <p className="text-slate-600">
                        Your account information helps us manage your subscription, provide customer support, 
                        and ensure secure access to your transcriptions.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-2">Service Improvement</h3>
                      <p className="text-slate-600">
                        We analyze usage patterns and performance metrics to improve our transcription 
                        accuracy and user experience. This data is aggregated and anonymized.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Data Security */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <Shield className="h-6 w-6 mr-3 text-primary" />
                Data Security & Protection
              </h2>
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Encryption</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600">
                      All data is encrypted in transit using TLS 1.3 and at rest using AES-256 encryption. 
                      Your files and transcripts are protected with the same security standards used by 
                      financial institutions.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Access Controls</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600">
                      Access to your data is strictly limited to authorized personnel who need it to 
                      provide support or maintain our services. All access is logged and monitored.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Data Retention</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600">
                      Audio files are automatically deleted after 30 days unless you choose to keep them. 
                      Transcripts are retained according to your account settings. You can delete any 
                      data at any time from your account dashboard.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Your Rights */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <UserCheck className="h-6 w-6 mr-3 text-primary" />
                Your Rights & Choices
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-3">Data Access & Control</h3>
                      <ul className="text-slate-600 space-y-2 text-sm">
                        <li>• View all your stored data and transcriptions</li>
                        <li>• Download your data in standard formats</li>
                        <li>• Delete individual files or your entire account</li>
                        <li>• Update your personal information</li>
                        <li>• Control sharing and privacy settings</li>
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-3">Communication Preferences</h3>
                      <ul className="text-slate-600 space-y-2 text-sm">
                        <li>• Opt out of marketing communications</li>
                        <li>• Choose notification preferences</li>
                        <li>• Control how we contact you</li>
                        <li>• Request account information by email</li>
                        <li>• File privacy-related complaints</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Data Sharing */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <FileX className="h-6 w-6 mr-3 text-primary" />
                Data Sharing & Third Parties
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <p className="text-slate-600">
                      <strong>We do not sell your personal data to third parties.</strong> We only share 
                      your information in the following limited circumstances:
                    </p>
                    <ul className="text-slate-600 space-y-2">
                      <li>• <strong>Service Providers:</strong> Trusted partners who help us deliver our services (cloud hosting, payment processing)</li>
                      <li>• <strong>Legal Requirements:</strong> When required by law or to protect our rights and users</li>
                      <li>• <strong>Business Transfers:</strong> In case of merger or acquisition (with the same privacy protections)</li>
                      <li>• <strong>Your Consent:</strong> When you explicitly choose to share content publicly or with specific individuals</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Contact Information */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                Questions About Privacy?
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-slate-600 mb-4">
                    If you have questions about this privacy policy or how we handle your data, 
                    please contact us:
                  </p>
                  <div className="space-y-2 text-slate-600">
                    <p><strong>Email:</strong> privacy@tryroy.com</p>
                    <p><strong>Address:</strong> Try Roy Inc., 123 Innovation Drive, San Francisco, CA 94105</p>
                    <p><strong>Phone:</strong> +1 (555) 123-4567</p>
                  </div>
                  <p className="text-sm text-slate-500 mt-6">
                    We will respond to privacy-related inquiries within 30 days.
                  </p>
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