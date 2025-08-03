import { useState, useEffect } from "react";
import {
  Bolt,
  Target,
  FileText,
  Users,
  Shield,
  Smartphone,
  Mic,
  Upload,
  Lock,
  Radio,
  ArrowRight,
  Brain,
  NotebookPen,
  Library,
  Sparkles,
  Stars,
  Clock,
  CheckCircle2,
  Globe,
  Zap,
  Database,
  HeadphonesIcon,
  BookOpen,
  X,
  FolderOpen,
  MessageCircle,
  Search,
  Download,
  Share,
  BarChart,
  CreditCard,
  AlertTriangle,
  Settings,
  Volume2,
  Check,
  Heart,
  Rocket,
  Crown,
  Building2,
} from "lucide-react";
import { Link } from "wouter";
// Removed framer-motion import for performance optimization
import Header from "@/components/header";
import PricingSection from "@/components/pricing-section";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import FeatureAccessGuard from "@/components/feature-access-guard";
import Logo from "@/components/logo";

export default function Home() {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: Brain,
      title: "AI Learning Platform",
      description:
        "Transform any content into interactive learning materials with AI-generated quizzes, flashcards, and study notes.",
      color: "bg-primary",
    },
    {
      icon: Bolt,
      title: "Smart Transcription",
      description:
        "Industry-leading accuracy with advanced AI models for audio/video transcription up to 10x faster than real-time.",
      color: "bg-emerald-500",
    },
    {
      icon: NotebookPen,
      title: "Interactive Content",
      description:
        "Generate personalized quizzes, flashcards, and comprehensive study notes from your transcribed content automatically.",
      color: "bg-violet-500",
    },
    {
      icon: Library,
      title: "Content Library",
      description:
        "Organize all your learning materials in subject-based libraries with AI chat assistance for deeper understanding.",
      color: "bg-amber-500",
    },
    {
      icon: FileText,
      title: "Multiple Formats",
      description:
        "Support for audio, video, PDFs, documents, and images. Export transcriptions and learning materials in various formats.",
      color: "bg-rose-500",
    },
    {
      icon: Shield,
      title: "Secure & Private",
      description:
        "Your files and learning data are encrypted and secure. GDPR compliant with enterprise-grade security.",
      color: "bg-cyan-500",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div id="hero" className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
            AI-Powered Learning Platform with{" "}
            <span className="text-primary">Smart Transcription</span>
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-8">
            Transform audio, video, and documents into interactive learning
            experiences. Generate quizzes, flashcards, and study notes with AI
            while getting accurate transcriptions for all your content.
          </p>
        </div>

        {/* Authenticated Dashboard */}
        {isAuthenticated ? (
          <div className="max-w-7xl mx-auto">
            {/* Navigation Blocks */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              <FeatureAccessGuard
                feature="file_transcription"
                fallbackContent={
                  <Card className="bg-white shadow-lg border border-slate-200 h-[400px]">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className="w-16 h-16 bg-gray-400 rounded-lg flex items-center justify-center mx-auto mb-4">
                        <Lock className="h-8 w-8 text-white" />
                      </div>
                      <h3 className="text-xl font-semibold text-slate-900 mb-2">
                        Transcribe Files
                      </h3>
                      <p className="text-slate-600 text-sm mb-4 flex-1">
                        Upload audio or video files for AI-powered transcription
                        with high accuracy.
                      </p>
                      <div className="space-y-1 text-xs text-slate-500 mb-4 text-center">
                        <div>• Up to 500MB file size</div>
                        <div>• Multiple audio/video formats</div>
                        <div>• Professional quality results</div>
                      </div>
                      <div className="flex items-center justify-center text-gray-500 font-medium text-sm mt-auto">
                        <Lock className="h-4 w-4 mr-1" />
                        Requires paid plan
                      </div>
                    </CardContent>
                  </Card>
                }
              >
                <Link href="/transcribe-files">
                  <Card className="bg-white shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-200 cursor-pointer group h-[400px]">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className="text-center flex-1 flex flex-col">
                        <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform">
                          <Upload className="h-8 w-8 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                          Transcribe Files
                        </h3>
                        <p className="text-slate-600 text-sm mb-4 flex-1">
                          Upload audio or video files for AI-powered
                          transcription with high accuracy.
                        </p>
                        <div className="space-y-1 text-xs text-slate-500 mb-4 text-center">
                          <div>• Up to 150MB file size</div>
                          <div>• Multiple audio/video formats</div>
                          <div>• Professional quality results</div>
                        </div>
                        <div className="flex items-center justify-center text-primary font-medium text-sm group-hover:text-primary/80 mt-auto">
                          Get Started <ArrowRight className="h-4 w-4 ml-1" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </FeatureAccessGuard>

              <Link href="/speech-to-text">
                <Card className="bg-white shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-200 cursor-pointer group h-[400px]">
                  <CardContent className="p-6 h-full flex flex-col">
                    <div className="text-center flex-1 flex flex-col">
                      <div className="w-16 h-16 bg-emerald-500 rounded-lg flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform">
                        <Mic className="h-8 w-8 text-white" />
                      </div>
                      <h3 className="text-xl font-semibold text-slate-900 mb-2">
                        Speech to Text
                      </h3>
                      <p className="text-slate-600 text-sm mb-4 flex-1">
                        Record speech directly in your browser with real-time
                        transcription.
                      </p>
                      <div className="space-y-1 text-xs text-slate-500 mb-4 text-center">
                        <div>• Real-time transcription</div>
                        <div>• No file upload needed</div>
                        <div>• Works in your browser</div>
                      </div>
                      <div className="flex items-center justify-center text-emerald-600 font-medium text-sm group-hover:text-emerald-500 mt-auto">
                        Start Recording <ArrowRight className="h-4 w-4 ml-1" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>

              <FeatureAccessGuard
                feature="audio_recordings"
                fallbackContent={
                  <Card className="bg-white shadow-lg border border-slate-200 h-[400px]">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className="text-center flex-1 flex flex-col">
                        <div className="w-16 h-16 bg-gray-400 rounded-lg flex items-center justify-center mx-auto mb-4">
                          <Lock className="h-8 w-8 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                          Audio Recordings
                        </h3>
                        <p className="text-slate-600 text-sm mb-4 flex-1">
                          Record, manage, and organize audio recordings with
                          professional features and AI transcription.
                        </p>
                        <div className="space-y-1 text-xs text-slate-500 mb-4 text-center">
                          <div>• Record and save audio</div>
                          <div>• AI-powered transcription</div>
                          <div>• Professional management</div>
                        </div>
                        <div className="flex items-center justify-center text-gray-500 font-medium text-sm mt-auto">
                          <Lock className="h-4 w-4 mr-1" />
                          Requires paid plan
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                }
              >
                <Link href="/audio-recordings">
                  <Card className="bg-white shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-200 cursor-pointer group h-[400px]">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className="text-center flex-1 flex flex-col">
                        <div className="w-16 h-16 bg-orange-500 rounded-lg flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform">
                          <Radio className="h-8 w-8 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                          Audio Recordings
                        </h3>
                        <p className="text-slate-600 text-sm mb-4 flex-1">
                          Record, manage, and organize audio recordings with
                          professional features and AI transcription.
                        </p>
                        <div className="space-y-1 text-xs text-slate-500 mb-4 text-center">
                          <div>• Record and save audio</div>
                          <div>• AI-powered transcription</div>
                          <div>• Professional management</div>
                        </div>
                        <div className="flex items-center justify-center text-orange-600 font-medium text-sm group-hover:text-orange-500 mt-auto">
                          Open Studio <ArrowRight className="h-4 w-4 ml-1" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </FeatureAccessGuard>

              <FeatureAccessGuard
                feature="learning_platform"
                fallbackContent={
                  <Card className="bg-white shadow-lg border border-slate-200 h-[400px]">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className="text-center flex-1 flex flex-col">
                        <div className="w-16 h-16 bg-gray-400 rounded-lg flex items-center justify-center mx-auto mb-4">
                          <Lock className="h-8 w-8 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                          Chat with PDF, Quizzes & Flashcards
                        </h3>
                        <p className="text-slate-600 text-sm mb-4 flex-1">
                          Create AI learning assistants, upload study materials,
                          and generate interactive quizzes and flashcards.
                        </p>
                        <div className="space-y-1 text-xs text-slate-500 mb-4 text-center">
                          <div>• AI-powered study assistants</div>
                          <div>• Auto-generate quizzes & flashcards</div>
                          <div>• Chat with uploaded materials</div>
                        </div>
                        <div className="flex items-center justify-center text-gray-500 font-medium text-sm mt-auto">
                          <Lock className="h-4 w-4 mr-1" />
                          Requires paid plan
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                }
              >
                <Link href="/learning-platform">
                  <Card className="bg-white shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-200 cursor-pointer group h-[400px]">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className="text-center flex-1 flex flex-col">
                        <div className="w-16 h-16 bg-purple-500 rounded-lg flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform">
                          <Brain className="h-8 w-8 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                          Chat with PDF, Quizzes & Flashcards
                        </h3>
                        <p className="text-slate-600 text-sm mb-4 flex-1">
                          Create AI learning assistants, upload study materials,
                          and generate interactive quizzes and flashcards.
                        </p>
                        <div className="space-y-1 text-xs text-slate-500 mb-4 text-center">
                          <div>• AI-powered study assistants</div>
                          <div>• Auto-generate quizzes & flashcards</div>
                          <div>• Chat with uploaded materials</div>
                        </div>
                        <div className="flex items-center justify-center text-purple-600 font-medium text-sm group-hover:text-purple-500 mt-auto">
                          Start Learning <ArrowRight className="h-4 w-4 ml-1" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </FeatureAccessGuard>

              <FeatureAccessGuard
                feature="content_library"
                fallbackContent={
                  <Card className="bg-white shadow-lg border border-slate-200 h-[400px]">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className="text-center flex-1 flex flex-col">
                        <div className="w-16 h-16 bg-gray-400 rounded-lg flex items-center justify-center mx-auto mb-4">
                          <Lock className="h-8 w-8 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                          Saved Quizzes, Flashcards and Notes
                        </h3>
                        <p className="text-slate-600 text-sm mb-4 flex-1">
                          Access and manage all your saved educational content
                          including quizzes, flashcards, and notes.
                        </p>
                        <div className="space-y-1 text-xs text-slate-500 mb-4 text-center">
                          <div>• Save all generated content</div>
                          <div>• Subject-based organization</div>
                          <div>• Quick content access</div>
                        </div>
                        <div className="flex items-center justify-center text-gray-500 font-medium text-sm mt-auto">
                          <Lock className="h-4 w-4 mr-1" />
                          Requires paid plan
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                }
              >
                <Link href="/content-library">
                  <Card className="bg-white shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-200 cursor-pointer group h-[400px]">
                    <CardContent className="p-6 h-full flex flex-col">
                      <div className="text-center flex-1 flex flex-col">
                        <div className="w-16 h-16 bg-teal-500 rounded-lg flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform">
                          <Library className="h-8 w-8 text-white" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                          Saved Quizzes, Flashcards and Notes
                        </h3>
                        <p className="text-slate-600 text-sm mb-4 flex-1">
                          Access and manage all your saved educational content
                          including quizzes, flashcards, and notes.
                        </p>
                        <div className="space-y-1 text-xs text-slate-500 mb-4 text-center">
                          <div>• Save all generated content</div>
                          <div>• Subject-based organization</div>
                          <div>• Quick content access</div>
                        </div>
                        <div className="flex items-center justify-center text-teal-600 font-medium text-sm group-hover:text-teal-500 mt-auto">
                          View Library <ArrowRight className="h-4 w-4 ml-1" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </FeatureAccessGuard>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-6xl mx-auto">
            {/* Main CTA Section - Optimized for Performance */}
            <div>
              <Card className="bg-white shadow-lg border border-slate-200 mb-12">
                <CardContent className="p-10">
                  <div className="text-center">
                    <div className="relative inline-block mb-6">
                      <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto shadow-lg">
                        <Sparkles className="h-10 w-10 text-white" />
                      </div>
                    </div>

                    <h3 className="text-2xl font-bold text-slate-900 mb-3 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                      Unlock AI-Powered Learning Platform
                    </h3>

                    <p className="text-lg text-slate-600 mb-8 max-w-2xl mx-auto leading-relaxed">
                      Transform any content into interactive learning
                      experiences. Generate AI-powered quizzes, flashcards, and
                      study notes while getting industry-leading transcription
                      accuracy.
                    </p>

                    <div className="grid md:grid-cols-2 gap-4 max-w-md mx-auto mb-6">
                      <Link href="/signup">
                        <Button
                          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-colors duration-200"
                          size="lg"
                        >
                          <Upload className="h-5 w-5 mr-2" />
                          <span>Start Creating</span>
                        </Button>
                      </Link>

                      <Link href="/signup">
                        <Button
                          variant="outline"
                          className="group border-2 border-slate-300 hover:border-blue-400 hover:bg-blue-50 transition-all duration-300"
                          size="lg"
                        >
                          <Mic className="h-5 w-5 mr-2 group-hover:animate-pulse" />
                          <span>Try Live Recording</span>
                        </Button>
                      </Link>
                    </div>

                    <div className="flex items-center justify-center gap-2 text-sm text-slate-600">
                      <Stars className="h-4 w-4 text-yellow-500" />
                      <span>Free plan includes speech-to-text</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
      {/* Show marketing content only when not authenticated */}
      {!isAuthenticated && (
        <>
          {/* Essential Tools Section */}
          <section id="features" className="py-20 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-slate-900 mb-4">
                  Essential Tools for Everyone
                </h2>
                <p className="text-lg text-slate-600">
                  Core tools that students, professionals, and everyday users
                  rely on daily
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
            </div>
          </section>

          {/* AI Learning Tools Section */}
          <section className="py-20 bg-gradient-to-br from-purple-50/50 to-blue-50/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
                      Create and organize comprehensive study notes with rich
                      text editing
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
            </div>
          </section>

          {/* Organization & Management Tools Section */}
          <section className="py-20 bg-slate-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-slate-900 mb-4">
                  Organization & Management Tools
                </h2>
                <p className="text-lg text-slate-600">
                  Professional tools to organize and manage all your content
                  efficiently
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 bg-indigo-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <Library className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-slate-900 mb-2">
                      Content Library
                    </h3>
                    <p className="text-sm text-slate-600">
                      Organize all your educational content in one centralized
                      library
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-teal-50 to-teal-100 border-teal-200">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 bg-teal-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <Search className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-slate-900 mb-2">
                      Smart Search
                    </h3>
                    <p className="text-sm text-slate-600">
                      Find any content instantly with intelligent search across
                      all files
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-rose-50 to-rose-100 border-rose-200">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 bg-rose-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <Settings className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-slate-900 mb-2">
                      Smart Templates
                    </h3>
                    <p className="text-sm text-slate-600">
                      Create custom templates for emails, summaries, and study
                      materials
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <Download className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-slate-900 mb-2">
                      Export Options
                    </h3>
                    <p className="text-sm text-slate-600">
                      Download content in multiple formats (TXT, PDF, DOCX)
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </section>

          {/* Pricing Section */}
          <section id="pricing" className="bg-white py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-16">
                <h2 className="text-4xl font-bold mb-4 text-slate-900">
                  Simple Plans for Everyone
                </h2>
                <p className="text-xl text-slate-600 max-w-2xl mx-auto">
                  Start free and unlock more powerful features as you need them
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 max-w-7xl mx-auto">
                {[
                  {
                    name: "Free",
                    price: "Free",
                    period: "Forever",
                    features: [
                      "Talk and get Transcription instantly",
                      "Record voice in your browser",
                      "Basic text from audio",
                      "Download as TXT, PDF, Word files",
                      "No credit card needed",
                      "Community help and support",
                      "Your data stays secure",
                    ],
                    buttonText: "Get Started Free",
                    buttonVariant: "outline" as const,
                    popular: false,
                  },
                  {
                    name: "Starter",
                    price: "$9.99",
                    period: "per month",
                    features: [
                      "Everything in Free plan",
                      "Upload audio & video files",
                      "10 hours of transcription monthly",
                      "Enhanced AI capabilities",
                      "Chat with your documents",
                      "Create study materials",
                      "Quiz yourself on any topic",
                      "Make flashcards automatically",
                      "Generate smart summaries",
                      "Turn content into emails",
                      "Create custom templates",
                      "Mobile-friendly interface",
                      "Export in multiple formats",
                      "Fast processing speed",
                    ],
                    buttonText: "Upgrade to Starter",
                    buttonVariant: "default" as const,
                    popular: false,
                  },
                  {
                    name: "Premium",
                    price: "$24.99",
                    period: "per month",
                    features: [
                      "Everything in Starter plan",
                      "40 hours of transcription monthly",
                      "Advanced AI capabilities",
                      "Advanced quiz generation",
                      "Comprehensive study tools",
                      "Organize with folders",
                      "Track your learning progress",
                      "Priority customer support",
                      "Faster processing speeds",
                      "Advanced customization options",
                    ],
                    buttonText: "Upgrade to Premium",
                    buttonVariant: "default" as const,
                    popular: true,
                  },
                  {
                    name: "Enterprise",
                    price: "Custom",
                    period: "Contact us",
                    features: [
                      "Everything in Premium plan",
                      "Unlimited transcription",
                      "Maximum AI capabilities",
                      "Team collaboration tools",
                      "Advanced security features",
                      "Analytics and reporting",
                      "Custom integrations",
                      "Personal account manager",
                      "Priority technical support",
                      "Custom billing and contracts",
                    ],
                    buttonText: "Contact Sales",
                    buttonVariant: "outline" as const,
                    popular: false,
                  },
                ]
                  .sort((a, b) => {
                    const order = {
                      Free: 0,
                      Starter: 1,
                      Premium: 2,
                      Enterprise: 3,
                    };
                    return (
                      order[a.name as keyof typeof order] -
                      order[b.name as keyof typeof order]
                    );
                  })
                  .map((plan, index) => (
                    <div key={plan.name}>
                      <Card
                        className={`h-full min-h-[550px] lg:min-h-[580px] ${
                          plan.popular
                            ? "bg-blue-600 text-white shadow-lg border-blue-600"
                            : "bg-white border-slate-200 shadow-lg"
                        }`}
                      >
                        {/* Popular badge */}
                        {plan.popular && (
                          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-white text-blue-600 px-3 py-1 rounded-full text-xs font-semibold">
                            Most Popular
                          </div>
                        )}

                        <CardContent className="p-6 lg:p-8 flex flex-col h-full">
                          <div className="text-center mb-6 lg:mb-8">
                            {/* Plan icon */}
                            <div
                              className={`w-12 h-12 lg:w-16 lg:h-16 mx-auto mb-3 lg:mb-4 rounded-xl flex items-center justify-center ${
                                plan.popular
                                  ? "bg-white text-blue-600"
                                  : "bg-blue-500 text-white"
                              }`}
                            >
                              {plan.name === "Free" && (
                                <Heart className="h-6 w-6 lg:h-8 lg:w-8" />
                              )}
                              {plan.name === "Starter" && (
                                <Rocket className="h-6 w-6 lg:h-8 lg:w-8" />
                              )}
                              {plan.name === "Premium" && (
                                <Crown className="h-6 w-6 lg:h-8 lg:w-8" />
                              )}
                              {plan.name === "Enterprise" && (
                                <Building2 className="h-6 w-6 lg:h-8 lg:w-8" />
                              )}
                            </div>

                            <h3
                              className={`text-xl lg:text-2xl font-bold mb-2 ${plan.popular ? "text-white" : "text-slate-900"}`}
                            >
                              {plan.name}
                            </h3>

                            <div
                              className={`text-3xl lg:text-4xl font-bold mb-1 ${plan.popular ? "text-white" : "text-slate-900"}`}
                            >
                              {plan.price}
                            </div>

                            <div
                              className={`text-sm ${plan.popular ? "text-blue-100" : "text-slate-500"}`}
                            >
                              {plan.period}
                            </div>
                          </div>

                          <ul className="space-y-2 lg:space-y-2.5 mb-6 lg:mb-8 flex-1">
                            {plan.features.map((feature, featureIndex) => (
                              <li
                                key={featureIndex}
                                className="flex items-center"
                              >
                                <div
                                  className={`mr-3 h-4 w-4 lg:h-5 lg:w-5 rounded-full flex items-center justify-center ${
                                    plan.popular
                                      ? "bg-white text-blue-600"
                                      : "bg-green-100"
                                  }`}
                                >
                                  <Check
                                    className={`h-2.5 w-2.5 lg:h-3 lg:w-3 ${
                                      plan.popular
                                        ? "text-blue-600"
                                        : "text-green-600"
                                    }`}
                                  />
                                </div>
                                <span
                                  className={`${plan.popular ? "text-white" : "text-slate-700"} text-sm lg:text-base leading-relaxed`}
                                >
                                  {feature}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <div>
                            <Button
                              className={`w-full font-semibold py-2.5 lg:py-3 text-sm lg:text-base ${
                                plan.popular
                                  ? "bg-white text-blue-600 hover:bg-gray-50"
                                  : "bg-blue-600 text-white hover:bg-blue-700"
                              }`}
                              variant={
                                plan.popular ? "secondary" : plan.buttonVariant
                              }
                              size="lg"
                              onClick={() => {
                                if (plan.name === "Enterprise") {
                                  window.location.href = "/contact";
                                } else {
                                  // All plans redirect to signup for unauthenticated users
                                  window.location.href = `/signup?plan=${plan.name.toLowerCase()}`;
                                }
                              }}
                            >
                              {plan.buttonText}
                              <ArrowRight className="h-4 w-4 ml-2" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  ))}
              </div>
            </div>
          </section>

          {/* Why Choose Try Roy Section */}
          <section className="py-20 bg-slate-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-slate-900 mb-4">
                  Why Choose Try Roy?
                </h2>
                <p className="text-lg text-slate-600">
                  See how Try Roy serves students, professionals, and everyday
                  users with everything they need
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
                            <span className="text-slate-600">
                              Basic Accuracy
                            </span>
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
            </div>
          </section>

          {/* Call to Action Section */}
          <section className="py-20 bg-gradient-to-r from-primary to-blue-600 mb-20">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
              <div className="text-white">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Ready to Transform Your Learning?
                </h2>
                <p className="text-xl mb-8 text-blue-100">
                  Join thousands of students and professionals using Try Roy to
                  learn faster and smarter
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <Link href="/signup">
                    <Button
                      size="lg"
                      className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-8 py-3"
                    >
                      Start Free Today
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                  <Link href="/contact">
                    <Button
                      size="lg"
                      variant="outline"
                      className="border-white text-white hover:bg-white hover:text-blue-600 font-semibold px-8 py-3"
                    >
                      Contact Sales
                    </Button>
                  </Link>
                </div>
                <p className="text-sm text-blue-100 mt-6">
                  No credit card required • Free plan available forever
                </p>
              </div>
            </div>
          </section>
        </>
      )}
      <footer className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            {/* Company Info */}
            <div className="md:col-span-1">
              <div className="mb-6">
                <Logo size="md" className="text-white [&_h1]:text-white" />
              </div>
              <p className="text-slate-300 leading-relaxed mb-4">
                Transform your learning with AI-powered transcription,
                interactive content generation, and smart study tools designed
                for students, professionals, and lifelong learners.
              </p>
              <p className="text-slate-400 text-sm">
                Trusted by thousands of users worldwide for accurate
                transcription and intelligent learning experiences.
              </p>
            </div>

            {/* Product Links */}
            <div>
              <h4 className="font-semibold mb-6 text-lg text-white">Product</h4>
              <ul className="space-y-3 text-slate-300">
                <li>
                  <a
                    href="#features"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>All Features</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </a>
                </li>
                <li>
                  <a
                    href="#pricing"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Pricing Plans</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </a>
                </li>

                <li>
                  <Link
                    href="/contact"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Enterprise</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Resources */}
            <div>
              <h4 className="font-semibold mb-6 text-lg text-white">
                Resources
              </h4>
              <ul className="space-y-3 text-slate-300">
                <li>
                  <Link
                    href="/help"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Help Center</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/community"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Community</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/status"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Status</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Contact Support</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Company & Legal */}
            <div>
              <h4 className="font-semibold mb-6 text-lg text-white">Company</h4>
              <ul className="space-y-3 text-slate-300">
                <li>
                  <Link
                    href="/privacy"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Privacy Policy</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Terms of Service</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/signup"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Create Account</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="hover:text-white transition-colors duration-200 flex items-center group"
                  >
                    <span>Sign In</span>
                    <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Section */}
          <div className="border-t border-slate-800 pt-8">
            <div className="flex flex-col md:flex-row justify-between items-center">
              <div className="text-slate-400 text-sm mb-4 md:mb-0">
                <p>&copy; 2025 Try Roy Inc. All rights reserved.</p>
                <p className="mt-1">
                  Advanced AI transcription and learning platform.
                </p>
              </div>

              <div className="flex items-center space-x-6 text-slate-400">
                <span className="text-xs">
                  Powered by AI{" "}
                  <Zap className="h-4 w-4 text-yellow-500 inline mx-1" /> Built
                  for the future
                </span>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                  <span className="text-xs">System Online</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
