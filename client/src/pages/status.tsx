import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertTriangle, XCircle, Clock, TrendingUp, Server, Database, Zap } from "lucide-react";
import Header from "@/components/header";
import Footer from "@/components/footer";
export default function Status() {


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Header />
      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
              System Status
            </h1>
            <p className="text-xl text-slate-600 max-w-3xl mx-auto">
              Real-time status and performance monitoring for all AudioScribe services.
              Stay informed about any service disruptions or maintenance.
            </p>
          </div>
        </div>
      </section>

      {/* Overall Status */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card className="mb-8">
            <CardHeader className="text-center">
              <div className="flex items-center justify-center mb-4">
                <CheckCircle className="h-8 w-8 text-green-500 mr-3" />
                <div>
                  <CardTitle className="text-2xl text-green-600">All Systems Operational</CardTitle>
                  <CardDescription className="text-lg">
                    All services are running normally
                  </CardDescription>
                </div>
              </div>
              <Badge className="bg-green-100 text-green-800">99.9% Uptime</Badge>
            </CardHeader>
          </Card>

          {/* Service Status */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Service Status</h2>
            
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Server className="h-5 w-5 text-slate-600 mr-3" />
                    <div>
                      <CardTitle className="text-lg">Web Application</CardTitle>
                      <CardDescription>Frontend and user interface</CardDescription>
                    </div>
                  </div>
                  <Badge className="bg-green-100 text-green-800">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Operational
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="text-slate-500">Response Time</div>
                    <div className="font-semibold">142ms</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Uptime (24h)</div>
                    <div className="font-semibold">100%</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Last Updated</div>
                    <div className="font-semibold">2 min ago</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Zap className="h-5 w-5 text-slate-600 mr-3" />
                    <div>
                      <CardTitle className="text-lg">Transcription API</CardTitle>
                      <CardDescription>Core transcription processing</CardDescription>
                    </div>
                  </div>
                  <Badge className="bg-green-100 text-green-800">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Operational
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="text-slate-500">Processing Time</div>
                    <div className="font-semibold">1.2x realtime</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Queue Length</div>
                    <div className="font-semibold">3 jobs</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Success Rate</div>
                    <div className="font-semibold">99.8%</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Database className="h-5 w-5 text-slate-600 mr-3" />
                    <div>
                      <CardTitle className="text-lg">Database</CardTitle>
                      <CardDescription>Data storage and retrieval</CardDescription>
                    </div>
                  </div>
                  <Badge className="bg-green-100 text-green-800">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Operational
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="text-slate-500">Query Time</div>
                    <div className="font-semibold">23ms</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Connections</div>
                    <div className="font-semibold">45/100</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Storage Used</div>
                    <div className="font-semibold">67%</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <TrendingUp className="h-5 w-5 text-slate-600 mr-3" />
                    <div>
                      <CardTitle className="text-lg">File Storage</CardTitle>
                      <CardDescription>Audio file upload and storage</CardDescription>
                    </div>
                  </div>
                  <Badge className="bg-green-100 text-green-800">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Operational
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="text-slate-500">Upload Speed</div>
                    <div className="font-semibold">45 MB/s</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Storage Used</div>
                    <div className="font-semibold">2.3 TB</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Availability</div>
                    <div className="font-semibold">100%</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Performance Metrics */}
      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
            Performance Metrics
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl font-bold text-green-600">99.9%</CardTitle>
                <CardDescription>Uptime (30 days)</CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl font-bold text-blue-600">1.2s</CardTitle>
                <CardDescription>Avg. Response Time</CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl font-bold text-purple-600">15,847</CardTitle>
                <CardDescription>Files Processed (24h)</CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-3xl font-bold text-orange-600">99.8%</CardTitle>
                <CardDescription>Success Rate</CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Incident History */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Recent Incidents</h2>
          
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <div>
                      <CardTitle className="text-lg">Resolved - Database Maintenance</CardTitle>
                      <CardDescription>January 1, 2025 • 2:00 AM - 2:30 AM PST</CardDescription>
                    </div>
                  </div>
                  <Badge variant="outline">Resolved</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600">
                  Scheduled database maintenance completed successfully. Service was briefly unavailable 
                  for 30 minutes during off-peak hours. All systems restored to normal operation.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <div>
                      <CardTitle className="text-lg">Resolved - Increased Response Times</CardTitle>
                      <CardDescription>December 28, 2024 • 3:15 PM - 3:45 PM PST</CardDescription>
                    </div>
                  </div>
                  <Badge variant="outline">Resolved</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600">
                  Temporary increase in API response times due to high traffic volume. 
                  Additional server capacity was deployed and performance returned to normal levels.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                    <div>
                      <CardTitle className="text-lg">Resolved - File Upload Issues</CardTitle>
                      <CardDescription>December 25, 2024 • 11:20 AM - 11:35 AM PST</CardDescription>
                    </div>
                  </div>
                  <Badge variant="outline">Resolved</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600">
                  Some users experienced difficulties uploading large files. The issue was 
                  identified and resolved within 15 minutes. No data was lost.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Maintenance Schedule */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Scheduled Maintenance</h2>
          
          <Card>
            <CardHeader className="text-center">
              <div className="flex items-center justify-center mb-4">
                <Clock className="h-6 w-6 text-blue-500 mr-3" />
                <CardTitle>No Scheduled Maintenance</CardTitle>
              </div>
              <CardDescription>
                All maintenance activities are currently completed. We'll notify you of any upcoming maintenance windows.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* Subscribe to Updates */}
      <section className="py-16 bg-primary text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">
            Stay Updated
          </h2>
          <p className="text-xl mb-8 text-primary-100">
            Get notified about service status changes and scheduled maintenance
          </p>
          <div className="flex justify-center space-x-4">
            <button className="bg-white text-primary px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors">
              Subscribe to Updates
            </button>
            <button className="border border-white text-white px-6 py-3 rounded-lg font-semibold hover:bg-white hover:text-primary transition-colors">
              RSS Feed
            </button>
          </div>
          <p className="text-sm text-primary-200 mt-6">
            Updates are sent only for incidents and scheduled maintenance
          </p>
        </div>
      </section>
      
      <Footer />
    </div>
  );
}