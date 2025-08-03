import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Book, MessageCircle, FileText, Mic, Upload, Settings, CreditCard } from "lucide-react";
import Header from "@/components/header";
import Footer from "@/components/footer";

export default function Help() {


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Header />
      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
              Help Center
            </h1>
            <p className="text-xl text-slate-600 max-w-3xl mx-auto mb-8">
              Find answers to your questions, learn how to use AudioScribe effectively, 
              and get the most out of our transcription platform.
            </p>
            
            {/* Search Bar */}
            <div className="max-w-2xl mx-auto relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
              <Input 
                placeholder="Search for help articles, guides, and FAQs..."
                className="pl-12 py-3 text-lg"
              />
              <Button className="absolute right-2 top-1/2 transform -translate-y-1/2">
                Search
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Help Categories */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
            Popular Help Topics
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Upload className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Getting Started</CardTitle>
                <CardDescription>
                  Learn how to upload files and create your first transcription
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Mic className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Audio Recording</CardTitle>
                <CardDescription>
                  Tips for recording high-quality audio for better transcription accuracy
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Settings className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Account Settings</CardTitle>
                <CardDescription>
                  Manage your profile, preferences, and subscription settings
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <CreditCard className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Billing & Plans</CardTitle>
                <CardDescription>
                  Information about pricing, billing, and subscription management
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Detailed Help Sections */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-12">
            {/* Getting Started */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <Book className="h-6 w-6 mr-3 text-primary" />
                Getting Started Guide
              </h2>
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">1. Creating Your Account</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600">
                      Sign up for AudioScribe with your email address. Choose from our Free, 
                      Premium, or Enterprise plans based on your transcription needs.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">2. Uploading Your First File</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600">
                      Navigate to "Transcribe Files" and drag & drop your audio or video file. 
                      We support over 100 audio/video formats up to 500MB including MP3, WAV, MP4, FLAC, AAC, OGG, M4A, AVI, MOV, WebM, and more.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">3. Real-time Speech Recognition</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600">
                      Use our "Speech to Text" feature for live transcription. Simply click the 
                      microphone button and start speaking. Perfect for meetings and notes.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">4. Audio Recording & Sharing</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-600">
                      Record audio directly in your browser using our "Audio Recorder" tool. 
                      Save recordings, transcribe them, and share with others using secure links.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Troubleshooting */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <MessageCircle className="h-6 w-6 mr-3 text-primary" />
                Troubleshooting
              </h2>
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Poor Transcription Quality</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• Ensure clear audio with minimal background noise</li>
                      <li>• Speak clearly and at a moderate pace</li>
                      <li>• Use high-quality recording equipment when possible</li>
                      <li>• Keep audio files in their original format when uploading</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">File Upload Issues</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• Check that your file is under 500MB</li>
                      <li>• Ensure you have a stable internet connection</li>
                      <li>• Try uploading during off-peak hours</li>
                      <li>• Contact support if the issue persists</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Microphone Not Working</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-slate-600 space-y-2">
                      <li>• Grant microphone permissions to your browser</li>
                      <li>• Check your device's microphone settings</li>
                      <li>• Try refreshing the page and allowing permissions again</li>
                      <li>• Test with a different browser if issues continue</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Best Practices */}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <FileText className="h-6 w-6 mr-3 text-primary" />
                Best Practices
              </h2>
              <Card>
                <CardContent className="pt-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-3">Audio Quality Tips</h3>
                      <ul className="text-slate-600 space-y-2 text-sm">
                        <li>• Record in a quiet environment</li>
                        <li>• Use a good quality microphone</li>
                        <li>• Avoid background music or noise</li>
                        <li>• Speak directly into the microphone</li>
                        <li>• Maintain consistent volume levels</li>
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 mb-3">File Management</h3>
                      <ul className="text-slate-600 space-y-2 text-sm">
                        <li>• Use descriptive filenames</li>
                        <li>• Keep original files as backup</li>
                        <li>• Download transcripts when complete</li>
                        <li>• Organize files by project or date</li>
                        <li>• Use sharing features for collaboration</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Support */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">
            Still Need Help?
          </h2>
          <p className="text-slate-600 mb-8">
            Can't find what you're looking for? Our support team is here to help you succeed.
          </p>
          <div className="flex justify-center space-x-4">
            <Button size="lg">
              Contact Support
            </Button>
            <Button variant="outline" size="lg">
              Join Community
            </Button>
          </div>
        </div>
      </section>
      
      <Footer />
    </div>
  );
}