import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/auth-context";
import AuthWrapper from "@/components/auth-wrapper";
import ProtectedRoute from "@/components/protected-route";
import AdminRoute from "@/components/admin-route";
import FeatureAccessGuard from "@/components/feature-access-guard";
import Home from "@/pages/home";
import AdminDashboard from "@/pages/admin-dashboard-enhanced";
import AdminDashboardSidebar from "@/pages/admin-dashboard-sidebar";
import AdminProrationDashboard from "@/pages/admin-proration-dashboard";
import TranscribeFiles from "@/pages/transcribe-files";
import TranscriptionDetail from "@/pages/transcription-detail";
import RecordingDetail from "@/pages/recording-detail";
import SpeechToText from "@/pages/speech-to-text";
import AudioRecorder from "@/pages/audio-recorder";
import AudioRecordings from "@/pages/audio-recordings";
import LearningPlatform from "@/pages/learning-platform";
import ContentLibrary from "@/pages/content-library";
import SubjectDetail from "@/pages/subject-detail";
import SubjectContentDetail from "@/pages/subject-content-detail";
import Profile from "@/pages/profile";

import Subscription from "@/pages/subscription";
import Checkout from "@/pages/checkout";
import Contact from "@/pages/contact";
import Help from "@/pages/help";
import Privacy from "@/pages/privacy";
import Terms from "@/pages/terms";
import Status from "@/pages/status";
import Community from "@/pages/community";
import SharedTranscription from "@/pages/shared-transcription";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import SignupPage from "@/pages/signup";
import VerifyEmailPage from "@/pages/verify-email";
import ForgotPasswordPage from "@/pages/forgot-password";
import ResetPasswordPage from "@/pages/reset-password";

import AIPerformanceMonitor from "@/components/ai-performance-monitor";
import { DocumentDetailPage } from "./pages/document-detail";
import { LibraryPage } from "./pages/library";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={LoginPage} />
      <Route path="/signup" component={SignupPage} />
      <Route path="/verify-email" component={() => <VerifyEmailPage />} />
      <Route path="/forgot-password" component={ForgotPasswordPage} />
      <Route path="/reset-password" component={ResetPasswordPage} />
      <Route path="/features">
        {() => {
          // Redirect to home page with features anchor
          window.location.href = "/#features";
          return null;
        }}
      </Route>
      <Route path="/pricing">
        {() => {
          // Redirect to home page with pricing anchor
          window.location.href = "/#pricing";
          return null;
        }}
      </Route>
      <Route path="/subscription-redirect">
        <ProtectedRoute>
          <Subscription />
        </ProtectedRoute>
      </Route>
      <Route path="/subscription">
        <ProtectedRoute>
          <Subscription />
        </ProtectedRoute>
      </Route>
      <Route path="/checkout/:planId?">
        <ProtectedRoute>
          <Checkout />
        </ProtectedRoute>
      </Route>
      <Route path="/contact" component={Contact} />
      <Route path="/help" component={Help} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/status" component={Status} />
      <Route path="/community" component={Community} />
      <Route path="/admin">
        <AdminRoute>
          <AdminDashboardSidebar />
        </AdminRoute>
      </Route>
      <Route path="/admin-dashboard">
        <AdminRoute>
          <AdminDashboardSidebar />
        </AdminRoute>
      </Route>
      <Route path="/admin-old">
        <AdminRoute>
          <AdminDashboard />
        </AdminRoute>
      </Route>
      <Route path="/admin/proration">
        <AdminRoute>
          <AdminProrationDashboard />
        </AdminRoute>
      </Route>
      <Route path="/transcribe-files">
        <ProtectedRoute>
          <TranscribeFiles />
        </ProtectedRoute>
      </Route>
      <Route path="/transcription/:id">
        <ProtectedRoute>
          <TranscriptionDetail />
        </ProtectedRoute>
      </Route>
      <Route path="/recording/:id">
        <ProtectedRoute>
          <RecordingDetail />
        </ProtectedRoute>
      </Route>
      <Route path="/speech-to-text">
        <ProtectedRoute>
          <SpeechToText />
        </ProtectedRoute>
      </Route>
      <Route path="/audio-recorder">
        <ProtectedRoute>
          <AudioRecorder />
        </ProtectedRoute>
      </Route>
      <Route path="/audio-recordings">
        <ProtectedRoute>
          <AudioRecordings />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute>
          <Home />
        </ProtectedRoute>
      </Route>
      <Route path="/learning-platform">
        <ProtectedRoute>
          <FeatureAccessGuard feature="learning_platform">
            <LearningPlatform />
          </FeatureAccessGuard>
        </ProtectedRoute>
      </Route>
      <Route path="/content-library">
        <ProtectedRoute>
          <ContentLibrary />
        </ProtectedRoute>
      </Route>
      <Route path="/library">
        <ProtectedRoute>
          <FeatureAccessGuard feature="learning_platform">
            <LibraryPage />
          </FeatureAccessGuard>
        </ProtectedRoute>
      </Route>
      <Route path="/documents/:id">
        <ProtectedRoute>
          <FeatureAccessGuard feature="learning_platform">
            <DocumentDetailPage />
          </FeatureAccessGuard>
        </ProtectedRoute>
      </Route>

      <Route path="/content-detail/:subjectId">
        <ProtectedRoute>
          <SubjectContentDetail />
        </ProtectedRoute>
      </Route>

      <Route path="/learning-platform/sais/:saiId/subjects/:subjectId">
        <ProtectedRoute>
          <FeatureAccessGuard feature="learning_platform">
            <SubjectDetail />
          </FeatureAccessGuard>
        </ProtectedRoute>
      </Route>

      <Route path="/subject/:subjectId">
        <ProtectedRoute>
          <FeatureAccessGuard feature="learning_platform">
            <SubjectDetail />
          </FeatureAccessGuard>
        </ProtectedRoute>
      </Route>
      <Route path="/profile">
        <ProtectedRoute>
          <Profile />
        </ProtectedRoute>
      </Route>
      <Route path="/share/:token" component={SharedTranscription} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <AuthWrapper>
            <Router />
            <AIPerformanceMonitor />
          </AuthWrapper>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
