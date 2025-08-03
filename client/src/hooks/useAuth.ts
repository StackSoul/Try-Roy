import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface User {
  id: number;
  name: string;
  email: string;
  subscriptionTier: string;
  monthlyUsage: number;
}

interface AuthResponse {
  user: User;
}

export function useAuth() {
  const { data: authData, isLoading } = useQuery<AuthResponse | null>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  return {
    user: authData?.user,
    isLoading,
    isAuthenticated: !!authData?.user,
  };
}

export function useSignup() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (userData: { name: string; email: string; password: string }) => {
      return await apiRequest("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify(userData)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      return await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/auth/logout", {
        method: "POST"
      });
    },
    onSuccess: () => {
      // Clear the auth query data immediately
      queryClient.setQueryData(["/api/auth/me"], null);
      // Clear all cached data
      queryClient.clear();
      // Force reload the page to reset app state
      window.location.reload();
    },
  });
}