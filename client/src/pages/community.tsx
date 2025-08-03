import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  MessageSquare, 
  Users, 
  Heart, 
  BookOpen, 
  Lightbulb, 
  Award,
  ExternalLink,
  Github,
  Twitter,
  MessageCircle
} from "lucide-react";
import Header from "@/components/header";
import Footer from "@/components/footer";
export default function Community() {


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <Header />
      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-slate-900 mb-6">
              Join Our Community
            </h1>
            <p className="text-xl text-slate-600 max-w-3xl mx-auto">
              Connect with thousands of AudioScribe users, share experiences, get help, 
              and help shape the future of AI transcription technology.
            </p>
          </div>
        </div>
      </section>

      {/* Community Stats */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-primary mb-2">15,000+</div>
              <div className="text-slate-600">Community Members</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">2,500+</div>
              <div className="text-slate-600">Questions Answered</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">500+</div>
              <div className="text-slate-600">Feature Requests</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">95%</div>
              <div className="text-slate-600">Satisfaction Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Community Platforms */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
            Where to Find Us
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                    <MessageSquare className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle>Discord Server</CardTitle>
                    <Badge className="mt-1">Most Active</Badge>
                  </div>
                </div>
                <CardDescription>
                  Real-time chat, voice channels, and community events
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Members:</span>
                    <span className="font-semibold">8,500+</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Online Now:</span>
                    <span className="font-semibold">1,200+</span>
                  </div>
                  <Button className="w-full">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Join Discord
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mr-4">
                    <MessageCircle className="h-6 w-6 text-orange-600" />
                  </div>
                  <div>
                    <CardTitle>Reddit Community</CardTitle>
                    <Badge variant="outline" className="mt-1">Growing</Badge>
                  </div>
                </div>
                <CardDescription>
                  Discussions, tips, and user-generated content
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Subscribers:</span>
                    <span className="font-semibold">4,200+</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Posts/Week:</span>
                    <span className="font-semibold">150+</span>
                  </div>
                  <Button variant="outline" className="w-full">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Visit r/AudioScribe
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mr-4">
                    <Github className="h-6 w-6 text-gray-600" />
                  </div>
                  <div>
                    <CardTitle>GitHub Discussions</CardTitle>
                    <Badge variant="outline" className="mt-1">Technical</Badge>
                  </div>
                </div>
                <CardDescription>
                  Feature requests, bug reports, and technical discussions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Open Issues:</span>
                    <span className="font-semibold">23</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Contributors:</span>
                    <span className="font-semibold">150+</span>
                  </div>
                  <Button variant="outline" className="w-full">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View on GitHub
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                    <Twitter className="h-6 w-6 text-blue-500" />
                  </div>
                  <div>
                    <CardTitle>Twitter/X</CardTitle>
                    <Badge variant="outline" className="mt-1">Updates</Badge>
                  </div>
                </div>
                <CardDescription>
                  Latest news, updates, and quick community interactions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Followers:</span>
                    <span className="font-semibold">12,000+</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Tweets/Week:</span>
                    <span className="font-semibold">25+</span>
                  </div>
                  <Button variant="outline" className="w-full">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Follow @TryRoy
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mr-4">
                    <BookOpen className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <CardTitle>Community Wiki</CardTitle>
                    <Badge variant="outline" className="mt-1">Knowledge</Badge>
                  </div>
                </div>
                <CardDescription>
                  User-contributed guides, tutorials, and best practices
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Articles:</span>
                    <span className="font-semibold">200+</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Contributors:</span>
                    <span className="font-semibold">80+</span>
                  </div>
                  <Button variant="outline" className="w-full">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Browse Wiki
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
                    <Users className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <CardTitle>User Groups</CardTitle>
                    <Badge variant="outline" className="mt-1">Local</Badge>
                  </div>
                </div>
                <CardDescription>
                  Local meetups and user groups in major cities
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Cities:</span>
                    <span className="font-semibold">15</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Next Event:</span>
                    <span className="font-semibold">Jan 15</span>
                  </div>
                  <Button variant="outline" className="w-full">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Find Meetups
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Community Guidelines */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
            Community Guidelines
          </h2>
          
          <div className="grid md:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <Heart className="h-6 w-6 text-red-500 mr-3" />
                  <CardTitle>Be Respectful</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-slate-600">
                  <li>• Treat all members with kindness and respect</li>
                  <li>• Use inclusive language and avoid discrimination</li>
                  <li>• Respect different opinions and experiences</li>
                  <li>• Help create a welcoming environment for newcomers</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <Lightbulb className="h-6 w-6 text-yellow-500 mr-3" />
                  <CardTitle>Share Knowledge</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-slate-600">
                  <li>• Share your experiences and best practices</li>
                  <li>• Help others solve problems and learn</li>
                  <li>• Contribute to documentation and tutorials</li>
                  <li>• Provide constructive feedback on features</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <MessageSquare className="h-6 w-6 text-blue-500 mr-3" />
                  <CardTitle>Stay On Topic</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-slate-600">
                  <li>• Keep discussions relevant to AudioScribe</li>
                  <li>• Use appropriate channels for different topics</li>
                  <li>• Search before posting duplicate questions</li>
                  <li>• Use clear, descriptive titles for posts</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <Award className="h-6 w-6 text-green-500 mr-3" />
                  <CardTitle>Quality Content</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-slate-600">
                  <li>• Provide detailed information when asking for help</li>
                  <li>• Share code examples and screenshots when relevant</li>
                  <li>• Mark solutions when your problem is resolved</li>
                  <li>• Avoid spam, self-promotion, or off-topic content</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Featured Community Content */}
      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-12">
            Community Highlights
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Most Helpful Member</CardTitle>
                <CardDescription>December 2024</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold">@TechMaven42</div>
                    <div className="text-sm text-slate-600">145 answers given</div>
                  </div>
                </div>
                <p className="text-sm text-slate-600">
                  "Always provides detailed, helpful responses with code examples. 
                  A true asset to our community!"
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Tutorial of the Month</CardTitle>
                <CardDescription>December 2024</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-3">
                  <div className="font-semibold">Building a Podcast Transcription Workflow</div>
                  <div className="text-sm text-slate-600">by @PodcastPro</div>
                </div>
                <p className="text-sm text-slate-600 mb-3">
                  Step-by-step guide to automate podcast transcription with AudioScribe API.
                </p>
                <Button variant="outline" size="sm">
                  Read Tutorial
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Feature Request Winner</CardTitle>
                <CardDescription>December 2024</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="mb-3">
                  <div className="font-semibold">Real-time Speaker Identification</div>
                  <div className="text-sm text-slate-600">Requested by @AudioEngineer</div>
                </div>
                <p className="text-sm text-slate-600 mb-3">
                  Most upvoted feature request - now in development!
                </p>
                <Badge className="bg-green-100 text-green-800">In Development</Badge>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Join Community CTA */}
      <section className="py-16 bg-primary text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">
            Ready to Join Our Community?
          </h2>
          <p className="text-xl mb-8 text-primary-100">
            Connect with fellow AudioScribe users, get help, and help shape the future of our platform
          </p>
          <div className="flex justify-center space-x-4">
            <Button size="lg" variant="secondary">
              Join Discord Server
            </Button>
            <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-primary">
              Browse All Platforms
            </Button>
          </div>
          <p className="text-sm text-primary-200 mt-6">
            Free to join • All skill levels welcome • Moderated by our team
          </p>
        </div>
      </section>
      
      <Footer />
    </div>
  );
}