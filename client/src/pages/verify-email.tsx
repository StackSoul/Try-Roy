import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { Mail, ArrowLeft, RefreshCw } from "lucide-react";
import Logo from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

import { useAuth } from "@/contexts/auth-context";

export default function VerifyEmailPage() {
  const { login } = useAuth();
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0); // Timer starts at 0, only starts when code is sent
  const [email, setEmail] = useState("");
  const [hasRequestedCode, setHasRequestedCode] = useState(false); // Track if user has requested code
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const { toast } = useToast();

  // Get email and plan from URL parameters
  const [planParam, setPlanParam] = useState<string | null>(null);
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const emailParam = urlParams.get('email');
    const plan = urlParams.get('plan');
    if (emailParam) {
      setEmail(emailParam);
    }
    if (plan) {
      setPlanParam(plan);
    }
  }, []);

  // Countdown timer - only runs when timeLeft > 0
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) return; // Only allow single digits
    
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all fields are filled
    if (newCode.every(digit => digit) && newCode.join('').length === 6) {
      handleVerification(newCode.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData.length === 6) {
      const newCode = pastedData.split('');
      setCode(newCode);
      handleVerification(pastedData);
    }
  };

  const handleVerification = async (verificationCode: string) => {
    setIsLoading(true);
    try {
      const result = await apiRequest('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({
          email,
          code: verificationCode,
        }),
      });

      if (result.user) {
        toast({
          title: "Email Verified!",
          description: "Your account has been verified successfully. Redirecting to sign in...",
        });
        
        // Navigate to sign in page or subscription page after successful verification
        setTimeout(() => {
          if (planParam) {
            window.location.href = `/login?plan=${planParam}`;
          } else {
            window.location.href = '/login';
          }
        }, 2000);
      }
    } catch (error: any) {
      toast({
        title: "Verification Failed",
        description: error.message || "Invalid verification code",
        variant: "destructive",
      });
      setCode(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetCode = async () => {
    setIsResending(true);
    try {
      await apiRequest('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      toast({
        title: "Code Sent",
        description: "A 6-digit verification code has been sent to your email",
      });
      setTimeLeft(120); // Reset timer to 2 minutes
      setHasRequestedCode(true);
      setCode(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch (error: any) {
      toast({
        title: "Failed to Send Code",
        description: error.message || "Failed to send verification code",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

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
              Verify Your Email
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="text-gray-600"
            >
              {email ? "To complete your sign-in, please verify your email." : "Enter your email verification code below."}
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="text-blue-600 font-medium"
            >
              {email}
            </motion.p>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Context message for users coming from login */}
            {email && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4"
              >
                <p className="text-sm text-blue-800">
                  <strong>Email verification required:</strong> Your account exists but needs to be verified before you can sign in. Please enter the verification code below.
                </p>
              </motion.div>
            )}

            {/* Verification Code Input */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="space-y-4"
            >
              <div className="flex justify-center space-x-2" onPaste={handlePaste}>
                {code.map((digit, index) => (
                  <motion.input
                    key={index}
                    ref={(el) => (inputRefs.current[index] = el)}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.6 + index * 0.1 }}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleCodeChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="w-12 h-12 text-center text-xl font-bold border-2 rounded-lg focus:border-blue-400 focus:outline-none transition-colors"
                    disabled={isLoading}
                  />
                ))}
              </div>

              {/* Timer - only show when active */}
              {timeLeft > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="text-center"
                >
                  <p className="text-sm text-gray-500">
                    Code expires in{" "}
                    <span className={`font-mono font-medium ${timeLeft < 30 ? 'text-red-500' : 'text-blue-600'}`}>
                      {formatTime(timeLeft)}
                    </span>
                  </p>
                </motion.div>
              )}
              
              {/* Message when no timer is active */}
              {timeLeft === 0 && !hasRequestedCode && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="text-center"
                >
                  <p className="text-sm text-gray-400">
                    Click "Get Code" below to receive a verification code
                  </p>
                </motion.div>
              )}
              
              {/* Message after code has been requested but timer expired */}
              {timeLeft === 0 && hasRequestedCode && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="text-center"
                >
                  <p className="text-sm text-gray-500">
                    Code expired. Click "Get Code" to receive a new verification code
                  </p>
                </motion.div>
              )}

              {/* Verify Button */}
              <Button
                onClick={() => handleVerification(code.join(''))}
                disabled={code.join('').length !== 6 || isLoading}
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
                      Verifying...
                    </motion.div>
                  ) : (
                    <motion.span
                      key="text"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      Verify Email
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </motion.div>

            {/* Resend Code */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.8 }}
              className="text-center space-y-4"
            >
              <p className="text-sm text-gray-600">Didn't receive the code?</p>
              <Button
                variant="outline"
                onClick={handleGetCode}
                disabled={isResending || (timeLeft > 0 && timeLeft > 60)} // Disable for first 60 seconds when timer is active
                className="text-blue-600 border-blue-200 hover:border-blue-400 transition-colors"
              >
                <AnimatePresence mode="wait">
                  {isResending ? (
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
                        className="mr-2"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </motion.div>
                      Sending...
                    </motion.div>
                  ) : (
                    <motion.span
                      key="text"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Get Code
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </motion.div>

            {/* Back Button */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.9 }}
              className="text-center"
            >
              <Link href="/signup">
                <button className="text-sm text-gray-600 hover:text-gray-800 transition-colors flex items-center justify-center mx-auto hover:underline">
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Back to Sign Up
                </button>
              </Link>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}