import { useState } from "react";
import {
  Bolt,
  Target,
  FileText,
  Users,
  Shield,
  Smartphone,
  Mic,
  Upload,
  Clock,
  CheckCircle2,
  Globe,
  Zap,
  Database,
  HeadphonesIcon,
  Brain,
  BookOpen,
  NotebookPen,
  Library,
  X,
  Radio,
  FolderOpen,
  MessageCircle,
  Search,
  Download,
  BarChart,
  CreditCard,
  AlertTriangle,
  Settings,
  Volume2,
} from "lucide-react";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";

import { useAuth } from "@/contexts/auth-context";

export default function Features() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();



  const technicalFeatures = [
    {
      icon: Brain,
      title: "Advanced AI Integration",
      description:
        "Powered by cutting-edge AI models for intelligent content generation and chat",
    },
    {
      icon: Zap,
      title: "Premium Speech Recognition",
      description:
        "Powered by industry-leading AI models for superior transcription accuracy",
    },
    {
      icon: Database,
      title: "Smart Content Library",
      description:
        "Organize learning materials with intelligent subject-based categorization",
    },
    {
      icon: BookOpen,
      title: "Multi-Format Processing",
      description:
        "Process documents, audio, video, and images with comprehensive format support",
    },
    {
      icon: NotebookPen,
      title: "Interactive Learning Tools",
      description:
        "Generate personalized quizzes, flashcards, and study notes from any content",
    },
    {
      icon: Library,
      title: "Content Organization",
      description:
        "Subject-based content management with search and categorization features",
    },
    {
      icon: Mic,
      title: "Voice Recording",
      description:
        "Browser-based voice recording with instant transcription and sharing capabilities",
    },
    {
      icon: Upload,
      title: "Batch Processing",
      description:
        "Upload and process multiple files simultaneously with queue management",
    },
  ];

  const onAuthClick = () => {
    if (isAuthenticated) {
      // Navigate to Dashboard if user is already logged in
      setLocation("/");
    } else {
      // Navigate to signup for non-authenticated users
      setLocation("/signup");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">
            AI-Powered Learning Platform with{" "}
            <span className="text-primary">Smart Transcription</span>
          </h1>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto mb-8">
            Whether you're a student studying for exams, a professional
            attending meetings, or someone who wants to organize their daily
            content - Try Roy has everything you need to stay productive and
            organized.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button size="lg" className="font-semibold" onClick={onAuthClick}>
              {isAuthenticated ? "Start Transcribing" : "Start Transcribing"}{" "}
              <Upload className="ml-2 h-5 w-5" />
            </Button>
            <Link href="/pricing">
              <Button variant="outline" size="lg">
                View Subscription
              </Button>
            </Link>
          </div>
        </div>



        {/* Essential Tools Section */}
        <section className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Essential Tools for Everyone
            </h2>
            <p className="text-lg text-slate-600">
              Core tools that students, professionals, and everyday users rely
              on daily
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Mic className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Speech-to-Text
                </h3>
                <p className="text-sm text-slate-600">
                  Record speech directly in your browser with real-time
                  transcription
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Radio className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Audio Recordings
                </h3>
                <p className="text-sm text-slate-600">
                  Record, manage, and organize audio with automatic
                  transcription
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-primary/10 to-primary/20 border-primary/20">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Upload className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  File Upload
                </h3>
                <p className="text-sm text-slate-600">
                  Upload audio, video, and documents for AI-powered
                  transcription
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <FolderOpen className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Folder Management
                </h3>
                <p className="text-sm text-slate-600">
                  Organize files in custom folders with drag-and-drop
                  functionality
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* AI Learning Tools Section */}
        <section className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              AI Learning Tools
            </h2>
            <p className="text-lg text-slate-600">
              Transform any content into interactive educational experiences
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Brain className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  AI Quiz Generation
                </h3>
                <p className="text-sm text-slate-600">
                  Auto-generate practice tests and quizzes from any content
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-violet-50 to-violet-100 border-violet-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-violet-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <NotebookPen className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  AI Flashcards
                </h3>
                <p className="text-sm text-slate-600">
                  Create interactive flashcards automatically from documents
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Study Notes
                </h3>
                <p className="text-sm text-slate-600">
                  Generate comprehensive study guides and key insights
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-cyan-50 to-cyan-100 border-cyan-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-cyan-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <MessageCircle className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  AI Chat Assistant
                </h3>
                <p className="text-sm text-slate-600">
                  Ask questions about your content and get instant answers
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Organization & Management Tools */}
        <section className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Organization & Management
            </h2>
            <p className="text-lg text-slate-600">
              Keep everything organized and accessible with smart management
              tools
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-indigo-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Library className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Subject Organization
                </h3>
                <p className="text-sm text-slate-600">
                  Organize content by subjects, classes, or projects
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-rose-50 to-rose-100 border-rose-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-rose-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Search className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Advanced Search
                </h3>
                <p className="text-sm text-slate-600">
                  Find any content instantly with powerful search capabilities
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Download className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Export & Download
                </h3>
                <p className="text-sm text-slate-600">
                  Download content in TXT, PDF, or DOCX formats
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-teal-50 to-teal-100 border-teal-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-teal-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <BarChart className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Progress Tracking
                </h3>
                <p className="text-sm text-slate-600">
                  Monitor your learning progress with detailed analytics
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Professional Features */}
        <section className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Professional Features
            </h2>
            <p className="text-lg text-slate-600">
              Advanced capabilities for professional and enterprise users
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-gray-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Settings className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Account Settings
                </h3>
                <p className="text-sm text-slate-600">
                  Manage your profile, preferences, and account security
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Users className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  User Management
                </h3>
                <p className="text-sm text-slate-600">
                  Manage user accounts, roles, and permissions
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-pink-50 to-pink-100 border-pink-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-pink-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <CreditCard className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Subscription Management
                </h3>
                <p className="text-sm text-slate-600">
                  Manage billing, subscriptions, and usage analytics
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">
                  Content Moderation
                </h3>
                <p className="text-sm text-slate-600">
                  Review and moderate user-generated content
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Technical Features */}
        <section className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Technical Excellence
            </h2>
            <p className="text-lg text-slate-600">
              Built with cutting-edge technology for enterprise reliability
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {technicalFeatures.map((feature, index) => (
              <Card
                key={index}
                className="bg-gradient-to-br from-slate-50 to-white border-slate-200"
              >
                <CardContent className="p-6 text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-slate-600">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Complete Feature Set */}
        <section className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Complete Feature Overview
            </h2>
            <p className="text-lg text-slate-600">
              Every single feature available in Try Roy - from basic tools to
              advanced capabilities
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Core Transcription Tools */}
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                  <Mic className="h-5 w-5 mr-2 text-blue-600" />
                  Core Transcription Tools
                </h3>
                <ul className="space-y-2 text-sm text-slate-600">
                  <li>• Speech-to-Text (Real-time browser recording)</li>
                  <li>• Audio Recordings (Record, save, manage)</li>
                  <li>• File Upload Transcription (Audio/Video files)</li>
                  <li>• Manual Notes Creation (Rich text editor)</li>
                  <li>• Document Import (PDF, DOCX, TXT, images)</li>
                  <li>• OCR Text Extraction (Images to text)</li>
                  <li>• Batch File Processing</li>
                  <li>• Multiple Format Support (15+ file types)</li>
                </ul>
              </CardContent>
            </Card>

            {/* AI Learning Features */}
            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                  <Brain className="h-5 w-5 mr-2 text-purple-600" />
                  AI Learning Features
                </h3>
                <ul className="space-y-2 text-sm text-slate-600">
                  <li>• AI Quiz Generation (Auto-generate practice tests)</li>
                  <li>• AI Flashcard Creation (Interactive study cards)</li>
                  <li>• Study Notes Generation (AI-powered summaries)</li>
                  <li>• AI Chat Assistant (Query your content)</li>
                  <li>• Learning Platform (Subject-based organization)</li>
                  <li>• Progress Tracking (Performance analytics)</li>
                  <li>• Content Analysis (Key insights extraction)</li>
                  <li>• Anti-Duplicate Generation (Unique content)</li>
                </ul>
              </CardContent>
            </Card>

            {/* Organization & Management */}
            <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                  <Library className="h-5 w-5 mr-2 text-green-600" />
                  Organization & Management
                </h3>
                <ul className="space-y-2 text-sm text-slate-600">
                  <li>• Content Library (Organize all materials)</li>
                  <li>• Subject Organization (Class/project-based)</li>
                  <li>• Folder Management (Custom folder structure)</li>
                  <li>• Advanced Search (Find any content instantly)</li>
                  <li>• Smart Categorization (Auto-tagging)</li>
                  <li>• Export & Download (TXT, PDF, DOCX)</li>
                  <li>• Sharing & Collaboration (Secure links)</li>
                  <li>• Version Control (Track content changes)</li>
                </ul>
              </CardContent>
            </Card>

            {/* Account & Subscription */}
            <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                  <Users className="h-5 w-5 mr-2 text-amber-600" />
                  Account & Subscription
                </h3>
                <ul className="space-y-2 text-sm text-slate-600">
                  <li>• Profile Management (Edit personal details)</li>
                  <li>• Subscription Management (Billing & plans)</li>
                  <li>• Usage Analytics (Track your consumption)</li>
                  <li>• Plan Comparison (Free, Starter, Premium)</li>
                  <li>• Payment Processing (Secure Stripe integration)</li>
                  <li>• Usage Limits (Token & transcription tracking)</li>
                  <li>• Overage Billing (Pay-per-use beyond limits)</li>
                  <li>• Subscription Cancellation (Manage billing)</li>
                </ul>
              </CardContent>
            </Card>

            {/* Technical & Security */}
            <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                  <Shield className="h-5 w-5 mr-2 text-red-600" />
                  Technical & Security
                </h3>
                <ul className="space-y-2 text-sm text-slate-600">
                  <li>• Enterprise Security (End-to-end encryption)</li>
                  <li>• GDPR Compliance (Privacy protection)</li>
                  <li>• Multi-device Access (Cross-platform sync)</li>
                  <li>• Real-time Processing (Instant results)</li>
                  <li>• Audio Enhancement (Noise reduction)</li>
                  <li>• Accuracy Validation (Quality assurance)</li>
                  <li>• Session Management (Secure authentication)</li>
                  <li>• API Rate Limiting (Performance optimization)</li>
                </ul>
              </CardContent>
            </Card>

            {/* Admin & Professional */}
            <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200">
              <CardContent className="p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                  <Settings className="h-5 w-5 mr-2 text-gray-600" />
                  Admin & Professional
                </h3>
                <ul className="space-y-2 text-sm text-slate-600">
                  <li>• Account Settings (Profile & preferences)</li>
                  <li>• Security Features (Two-factor authentication)</li>
                  <li>• Data Privacy (GDPR compliance)</li>
                  <li>• Team Collaboration (Share & organize)</li>
                  <li>• Enterprise Features (Bulk operations)</li>
                  <li>• API Access (Developer integrations)</li>
                  <li>• Custom Workflows (Automation)</li>
                  <li>• Professional Support (Priority assistance)</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Feature Comparison */}
        <section className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Why Choose Try Roy?
            </h2>
            <p className="text-lg text-slate-600">
              See how Try Roy serves students, professionals, and everyday users
              with everything they need
            </p>
          </div>

          <Card className="bg-white shadow-xl border-slate-200">
            <CardContent className="p-8">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-4 px-4 font-semibold text-slate-900">
                        Feature
                      </th>
                      <th className="text-center py-4 px-4 font-semibold text-primary">
                        Try Roy
                      </th>
                      <th className="text-center py-4 px-4 font-semibold text-slate-600">
                        Traditional Tools
                      </th>
                      <th className="text-center py-4 px-4 font-semibold text-slate-600">
                        Basic Transcription
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <td className="py-4 px-4 text-slate-700">
                        AI Content Analysis
                      </td>
                      <td className="py-4 px-4 text-center">
                        <CheckCircle2 className="h-5 w-5 text-emerald-500 mx-auto" />
                      </td>
                      <td className="py-4 px-4 text-center">
                        <X className="h-5 w-5 text-red-500 mx-auto" />
                      </td>
                      <td className="py-4 px-4 text-center">
                        <X className="h-5 w-5 text-red-500 mx-auto" />
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-4 px-4 text-slate-700">
                        Interactive Content Tools
                      </td>
                      <td className="py-4 px-4 text-center">
                        <CheckCircle2 className="h-5 w-5 text-emerald-500 mx-auto" />
                      </td>
                      <td className="py-4 px-4 text-center">
                        <X className="h-5 w-5 text-red-500 mx-auto" />
                      </td>
                      <td className="py-4 px-4 text-center">
                        <X className="h-5 w-5 text-red-500 mx-auto" />
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-4 px-4 text-slate-700">
                        Content Organization
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="text-emerald-600 font-semibold">
                          Intelligent Library
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center text-slate-600">
                        Manual Organization
                      </td>
                      <td className="py-4 px-4 text-center text-slate-600">
                        Basic Files
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-4 px-4 text-slate-700">
                        AI Chat Assistant
                      </td>
                      <td className="py-4 px-4 text-center">
                        <CheckCircle2 className="h-5 w-5 text-emerald-500 mx-auto" />
                      </td>
                      <td className="py-4 px-4 text-center">
                        <X className="h-5 w-5 text-red-500 mx-auto" />
                      </td>
                      <td className="py-4 px-4 text-center">
                        <X className="h-5 w-5 text-red-500 mx-auto" />
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-4 px-4 text-slate-700">
                        High-Quality Transcription
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="text-emerald-600 font-semibold">
                          Advanced AI Models
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <X className="h-5 w-5 text-red-500 mx-auto" />
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="text-slate-600">Basic Accuracy</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-4 px-4 text-slate-700">
                        Multi-Format Support
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="text-emerald-600 font-semibold">
                          15+ Formats
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <X className="h-5 w-5 text-red-500 mx-auto" />
                      </td>
                      <td className="py-4 px-4 text-center text-slate-600">
                        Audio Only
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Call to Action */}
        <section className="text-center bg-gradient-to-r from-primary to-blue-600 rounded-3xl p-12 text-white">
          <h2 className="text-3xl font-bold mb-4">
            Ready to Transform Your Productivity?
          </h2>
          <p className="text-lg mb-8 opacity-90">
            Join thousands of students acing their exams, professionals staying
            organized, and everyday users who've found the perfect tool for
            managing their content.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button
              size="lg"
              className="bg-white text-primary hover:bg-gray-100 font-semibold"
              onClick={onAuthClick}
            >
              {isAuthenticated ? "Go to Dashboard" : "Start Today"}
            </Button>
            <Link href="/pricing">
              <Button
                variant="outline"
                size="lg"
                className="border-white text-white hover:bg-white hover:text-primary"
              >
                View Pricing
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
