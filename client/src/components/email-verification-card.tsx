import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Send, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function EmailVerificationCard() {
  const [verificationCode, setVerificationCode] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const sendVerificationMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/auth/send-verification-existing", {
        method: "POST",
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Verification Email Sent",
        description: data.message || "Check your email for the verification code",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Send Email",
        description: error.message || "Unable to send verification email",
        variant: "destructive",
      });
    },
  });

  const verifyCodeMutation = useMutation({
    mutationFn: async (code: string) => {
      return await apiRequest("/api/auth/verify-existing-user", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
    },
    onSuccess: (data) => {
      setIsVerified(true);
      toast({
        title: "Email Verified!",
        description: data.message || "Your email has been successfully verified",
      });
      // Refresh user data
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (error: any) => {
      toast({
        title: "Verification Failed",
        description: error.message || "Invalid verification code",
        variant: "destructive",
      });
    },
  });

  const handleSendVerification = () => {
    sendVerificationMutation.mutate();
  };

  const handleVerifyCode = () => {
    if (verificationCode.length === 6) {
      verifyCodeMutation.mutate(verificationCode);
    } else {
      toast({
        title: "Invalid Code",
        description: "Please enter a 6-digit verification code",
        variant: "destructive",
      });
    }
  };

  if (isVerified) {
    return (
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <div>
                <h3 className="font-semibold text-green-800">Email Verified!</h3>
                <p className="text-sm text-green-600">Your email address has been successfully verified.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ y: 10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <Card className="border-orange-200 bg-orange-50">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2 text-orange-800">
            <AlertCircle className="w-5 h-5" />
            <span>Email Verification Required</span>
          </CardTitle>
          <p className="text-xs text-gray-500 mt-2">
            Don't see the email? Check your spam folder
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-orange-700">
            Your email address is not verified yet. Please verify your email to access all features.
          </p>

          <div className="space-y-3">
            <Button
              onClick={handleSendVerification}
              disabled={sendVerificationMutation.isPending}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white"
            >
              <motion.div
                animate={sendVerificationMutation.isPending ? { rotate: 360 } : { rotate: 0 }}
                transition={{ duration: 1, repeat: sendVerificationMutation.isPending ? Infinity : 0 }}
                className="mr-2"
              >
                <Send className="w-4 h-4" />
              </motion.div>
              {sendVerificationMutation.isPending ? "Sending..." : "Send Verification Email"}
            </Button>

            <div className="flex space-x-2">
              <Input
                type="text"
                placeholder="Enter 6-digit code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                maxLength={6}
                className="text-center text-lg tracking-wider"
              />
              <Button
                onClick={handleVerifyCode}
                disabled={verifyCodeMutation.isPending || verificationCode.length !== 6}
                variant="outline"
                className="border-orange-300 text-orange-700 hover:bg-orange-100"
              >
                {verifyCodeMutation.isPending ? "Verifying..." : "Verify"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}