import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import Logo from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { loginUserSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { z } from "zod";

type LoginFormData = z.infer<typeof loginUserSchema>;

declare global {
  interface Window {
    google: any;
  }
}

import { useAuth } from "@/contexts/auth-context";

export default function LoginPage() {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [loginError, setLoginError] = useState<string>("");
  const [authStatus, setAuthStatus] = useState<{
    type: 'success' | 'error' | 'cancelled' | 'info';
    message: string;
  } | null>(null);
  const [, setLocation] = useLocation();

  // Get plan parameter from URL
  const urlParams = new URLSearchParams(window.location.search);
  const planParam = urlParams.get('plan');

  const { toast } = useToast();

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginUserSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // Initialize Google Sign-In
  useEffect(() => {
    // Clear any existing Google cookies/state
    document.cookie = 'g_state=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.google.com;';
    document.cookie = 'g_oauth=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.google.com;';

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google) {
        // Google Sign-In initialization

        // Initialize Google Sign-In with enhanced cancellation detection
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          callback: handleGoogleSignIn,
          auto_select: false,
          cancel_on_tap_outside: true,
          state_cookie_domain: 'none',
          // Enhanced cancellation callback
          native_callback: (response: any) => {
            if (response.error === 'popup_closed_by_user' || response.error === 'access_denied') {
              setAuthStatus({
                type: 'cancelled',
                message: 'Sign-in was cancelled. You can try again anytime.'
              });
              setIsGoogleLoading(false);
            }
          }
        });

        // Disable auto-select to force account chooser every time
        window.google.accounts.id.disableAutoSelect();

        // Clear any existing Google session state to prevent personalization
        if (window.google && window.google.accounts && window.google.accounts.id) {
          window.google.accounts.id.cancel();
          // Revoke any existing sessions to ensure clean state
          try {
            window.google.accounts.id.revoke('', () => {});
          } catch (e) {
            // Silently ignore if revoke fails
          }
        }

        // Also render the button immediately with generic text
        const buttonContainer = document.getElementById('google-signin-button');
        if (buttonContainer) {
          window.google.accounts.id.renderButton(buttonContainer, {
            theme: 'outline',
            size: 'large',
            text: 'signin_with', // Generic "Sign in with Google" text
            width: 350,
            height: 48,
            locale: 'en',
            type: 'standard' // Use standard button type to avoid personalization
          });
        }
        // Google Sign-In ready
      }
    };
    document.head.appendChild(script);

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, []);

  const handleGoogleSignIn = async (response: any) => {
    // Clear any previous status messages
    setAuthStatus(null);
    setLoginError("");
    setIsGoogleLoading(true);

    try {
      if (!response || !response.credential) {
        // User likely canceled the sign-in process
        setAuthStatus({
          type: 'cancelled',
          message: 'Google Sign-In was cancelled. You can try again or use email sign-in below.'
        });
        return;
      }

      setAuthStatus({
        type: 'info',
        message: 'Signing you in with Google...'
      });

      const result = await apiRequest('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ idToken: response.credential }),
      });
      if (result.user) {
        setAuthStatus({
          type: 'success',
          message: 'Successfully signed in! Redirecting...'
        });

        // Small delay to show success message
        setTimeout(() => {
          // Navigate to subscription page if plan parameter exists, otherwise dashboard
          const redirectPath = planParam ? '/subscription' : '/dashboard';
          login(result.user, redirectPath);
        }, 1000);
      }
    } catch (error: any) {
      // Log error type only, not sensitive details
      setAuthStatus({
        type: 'error',
        message: error.message || "Failed to sign in with Google. Please try again."
      });
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setLoginError(""); // Clear previous errors
    try {
      const result = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      });

      if (result.user) {
        // Navigate to subscription page if plan parameter exists, otherwise dashboard
        const redirectPath = planParam ? '/subscription' : '/dashboard';
        login(result.user, redirectPath);
      }
    } catch (error: any) {
      // Check if the error is about email verification
      if (error.message?.includes("verify your email") || error.message?.includes("email verification")) {
        setLoginError("Your email address needs to be verified before you can sign in. Redirecting to verification page...");

        // Navigate to verification page after a short delay with plan parameter
        setTimeout(() => {
          const verifyUrl = planParam 
            ? `/verify-email?email=${encodeURIComponent(data.email)}&plan=${planParam}`
            : `/verify-email?email=${encodeURIComponent(data.email)}`;
          setLocation(verifyUrl);
        }, 2000);
      } else {
        setLoginError(error.message || "Invalid email or password");
      }
    } finally {
      setIsLoading(false);
    }
  };



  const getStatusIcon = (type: string) => {
    switch (type) {
      case 'success': return '✓';
      case 'error': return '✕';
      case 'cancelled': return '⊘';
      case 'info': return 'ℹ';
      default: return '';
    }
  };

  const getStatusColor = (type: string) => {
    switch (type) {
      case 'success': return 'bg-green-50 border-green-200 text-green-700';
      case 'error': return 'bg-red-50 border-red-200 text-red-700';
      case 'cancelled': return 'bg-orange-50 border-orange-200 text-orange-700';
      case 'info': return 'bg-blue-50 border-blue-200 text-blue-700';
      default: return 'bg-gray-50 border-gray-200 text-gray-700';
    }
  };

  const renderGoogleButton = () => (
    <div className="w-full">
      {isGoogleLoading ? (
        <Button 
          disabled 
          className="w-full h-12 bg-gray-100 text-gray-600 border border-gray-300"
        >
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
            <span>Signing in with Google...</span>
          </div>
        </Button>
      ) : (
        <div id="google-signin-button" className="w-full flex justify-center"></div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
          <CardHeader className="space-y-2 text-center pb-4">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mb-6"
            >
              <Logo size="lg" layout="vertical" />
            </motion.div>
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"
            >
              Welcome Back
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="text-gray-600"
            >
              Sign in to your Try Roy account
            </motion.p>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Google Sign-In Button */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              {renderGoogleButton()}
            </motion.div>

            {/* Enhanced Status Messages */}
            <AnimatePresence>
              {authStatus && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className={`p-3 rounded-lg border ${getStatusColor(authStatus.type)}`}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{getStatusIcon(authStatus.type)}</span>
                    <p className="text-sm font-medium">{authStatus.message}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Divider */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="relative"
            >
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-500">Or continue with email</span>
              </div>
            </motion.div>

            {/* Login Form */}
            <motion.form
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                  Email
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    {...form.register("email")}
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    className="pl-10 h-12 border-2 focus:border-blue-400 transition-colors"
                  />
                </div>
                {form.formState.errors.email && (
                  <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-red-600"
                  >
                    {form.formState.errors.email.message}
                  </motion.p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    {...form.register("password")}
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    className="pl-10 pr-10 h-12 border-2 focus:border-blue-400 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {form.formState.errors.password && (
                  <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-red-600"
                  >
                    {form.formState.errors.password.message}
                  </motion.p>
                )}
              </div>

              <div className="flex justify-end">
                <Link href="/forgot-password">
                  <button
                    type="button"
                    className="text-sm text-blue-600 hover:text-blue-700 transition-colors hover:underline"
                  >
                    Forgot your password?
                  </button>
                </Link>
              </div>

              {/* Login Error Display */}
              {loginError && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-red-50 border border-red-200 rounded-lg"
                >
                  <p className="text-sm text-red-600 text-center">{loginError}</p>
                </motion.div>
              )}

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium transition-all duration-200 transform hover:scale-[1.02]"
              >
                <AnimatePresence mode="wait">
                  {isLoading ? (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center"
                    >
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity }}
                        className="w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"
                      />
                      Signing in...
                    </motion.div>
                  ) : (
                    <motion.span
                      key="text"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      Sign In
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </motion.form>

            {/* Sign Up Link */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.7 }}
              className="text-center"
            >
              <p className="text-sm text-gray-600">
                Don't have an account?{" "}
                <Link href="/signup">
                  <span className="text-blue-600 hover:text-blue-700 font-medium hover:underline transition-colors">
                    Sign up
                  </span>
                </Link>
              </p>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}