import { motion } from "framer-motion";
import { useAuth } from "@/contexts/auth-context";
import { useLocation } from "wouter";

interface AuthWrapperProps {
  children: React.ReactNode;
}

export default function AuthWrapper({ children }: AuthWrapperProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [location] = useLocation();

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity }}
            className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"
          />
          <p className="text-gray-600">Loading AudioScribe...</p>
        </motion.div>
      </div>
    );
  }

  // Define public routes that don't require authentication
  const publicRoutes = [
    "/", "/login", "/signup", "/forgot-password", "/reset-password",
    "/features", "/about", "/pricing", "/contact", "/help", 
    "/privacy", "/terms", "/status", "/community"
  ];

  const isPublicRoute = publicRoutes.includes(location) || location.startsWith("/share/");

  // If user is authenticated, always show the app
  if (isAuthenticated && user) {
    return <>{children}</>;
  }

  // If user is not authenticated and trying to access a protected route
  if (!isAuthenticated && !isPublicRoute) {
    // Redirect to login by showing the main app (which will handle the redirect)
    return <>{children}</>;
  }

  // For public routes or unauthenticated users, show the app
  return <>{children}</>;
}