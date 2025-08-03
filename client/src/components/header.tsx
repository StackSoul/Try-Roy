import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { User, LogOut, Menu, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Logo from "@/components/logo";

interface FeatureAccessResponse {
  canAccessFeature: boolean;
  reason?: string;
}

interface NavItem {
  path: string;
  label: string;
  requiresPaid?: boolean;
}

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");

  // Scroll detection for unauthenticated users
  useEffect(() => {
    if (isAuthenticated) return;

    const handleScroll = () => {
      const sections = ["hero", "features", "pricing"];
      const scrollPosition = window.scrollY + 100;

      for (const sectionId of sections) {
        const element = document.getElementById(sectionId);
        if (element) {
          const elementTop = element.offsetTop;
          const elementHeight = element.offsetHeight;

          if (
            scrollPosition >= elementTop &&
            scrollPosition < elementTop + elementHeight
          ) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll(); // Check initial position

    return () => window.removeEventListener("scroll", handleScroll);
  }, [isAuthenticated]);

  const handleLearningPlatformClick = (
    e: React.MouseEvent,
    requiresPaid?: boolean,
  ) => {
    if (requiresPaid) {
      e.preventDefault();
      toast({
        title: "Paid Plan Required",
        description:
          "Please upgrade to a paid plan to access the Learning Platform.",
        variant: "destructive",
      });
    }
  };

  // Check if user has access to learning platform
  const { data: learningPlatformAccess } = useQuery<FeatureAccessResponse>({
    queryKey: ["/api/feature-access/learning_platform"],
    enabled: isAuthenticated,
  });

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: "Logged out successfully",
        description: "See you next time!",
      });
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "Logout failed",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Build navigation items based on authentication and feature access
  const baseAuthenticatedItems: NavItem[] = [
    { path: "/", label: "Dashboard" },
  ];

  // Add admin panel for admin users
  if (user?.role === "admin" || user?.role === "super_admin") {
    baseAuthenticatedItems.push({
      path: "/admin",
      label: "Admin Panel",
    });
  }

  const baseUnauthenticatedItems: NavItem[] = [
    { path: "/#hero", label: "Home" },
    { path: "/#features", label: "Features" },
    { path: "/#pricing", label: "Pricing" },
  ];

  const navItems: NavItem[] = isAuthenticated
    ? baseAuthenticatedItems
    : baseUnauthenticatedItems;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo - Always visible */}
          <Link href="/" className="flex-shrink-0">
            <Logo size="md" />
          </Link>

          {/* Desktop Navigation - Hidden on mobile and tablet */}
          <nav className="hidden lg:flex items-center space-x-6 xl:space-x-8">
            {!isAuthenticated && navItems.map((item) => (
              <Link
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  if (item.path.startsWith("/#")) {
                    e.preventDefault();
                    const targetId = item.path.substring(2); // Remove "/#"
                    const element = document.getElementById(targetId);
                    if (element) {
                      element.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }
                  } else {
                    handleLearningPlatformClick(e, item.requiresPaid);
                  }
                }}
                className={`transition-colors text-sm font-medium ${
                  (!isAuthenticated &&
                    item.path.includes("#") &&
                    activeSection === item.path.substring(2)) ||
                  (isAuthenticated && location === item.path)
                    ? "text-primary font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Desktop Auth Buttons - Hidden on mobile and tablet */}
          <div className="hidden lg:flex items-center space-x-3">
            {isAuthenticated ? (
              <>
                {/* Admin panel for admin users - First */}
                {(user?.role === "admin" || user?.role === "super_admin") && (
                  <Link href="/admin">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`text-sm font-medium ${
                        location === "/admin" 
                          ? "text-primary font-semibold bg-primary/5" 
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Admin Panel
                    </Button>
                  </Link>
                )}

                {/* Dashboard - Second */}
                <Link href="/">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`text-sm font-medium ${
                      location === "/" 
                        ? "text-primary font-semibold bg-primary/5" 
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Dashboard
                  </Button>
                </Link>

                {/* Upgrade button for free plan users - Middle */}
                {user?.subscriptionTier === 'free' && (
                  <Link href="/subscription">
                    <Button
                      size="sm"
                      className="bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 font-medium"
                    >
                      Upgrade
                    </Button>
                  </Link>
                )}
                
                {/* Profile - Fourth */}
                <Link href="/profile">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex items-center space-x-2 text-sm text-slate-600 hover:text-slate-900"
                  >
                    <User className="h-4 w-4" />
                    <span className="hidden lg:block">{user?.name}</span>
                  </Button>
                </Link>

                {/* Sign Out - Last */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="flex items-center space-x-2"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden lg:block">Sign Out</span>
                </Button>
              </>
            ) : (
              <>
                <Link href="/signup">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="bg-blue-500 text-white hover:text-white hover:bg-blue-600 hover:scale-105 transition-all duration-200"
                  >
                    Create Account
                  </Button>
                </Link>
                <Link href="/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="bg-blue-500 text-white hover:text-white hover:bg-blue-600 hover:scale-105 transition-all duration-200"
                  >
                    Sign In
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button - Visible on mobile and tablet */}
          <button
            className="lg:hidden p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Mobile Menu - Dropdown */}
        {isMobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                    (!isAuthenticated &&
                      item.path.includes("#") &&
                      activeSection === item.path.substring(2)) ||
                    (isAuthenticated && location === item.path)
                      ? "text-primary bg-primary/5 font-semibold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                  onClick={(e) => {
                    if (item.path.startsWith("/#")) {
                      e.preventDefault();
                      setIsMobileMenuOpen(false); // Close mobile menu
                      const targetId = item.path.substring(2); // Remove "/#"
                      const element = document.getElementById(targetId);
                      if (element) {
                        element.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }
                    } else {
                      handleLearningPlatformClick(e, item.requiresPaid);
                      setIsMobileMenuOpen(false);
                    }
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {/* Mobile Auth Section */}
            <div className="pt-2 pb-3 border-t border-slate-200">
              {isAuthenticated ? (
                <div className="px-2 space-y-1">
                  {/* Upgrade button for free plan users in mobile */}
                  {user?.subscriptionTier === 'free' && (
                    <Link href="/subscription">
                      <Button
                        className="w-full justify-start bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 font-medium mb-2"
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        Upgrade
                      </Button>
                    </Link>
                  )}
                  
                  <Link href="/profile">
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-slate-600 hover:text-slate-900"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <User className="h-4 w-4 mr-2" />
                      {user?.name}
                    </Button>
                  </Link>

                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              ) : (
                <div className="px-2 space-y-3">
                  <Link href="/login" className="block">
                    <Button
                      variant="ghost"
                      className="w-full justify-start bg-blue-500 text-white hover:text-white hover:bg-blue-600"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/signup" className="block mt-3">
                    <Button
                      variant="ghost"
                      className="w-full justify-start bg-blue-500 text-white hover:text-white hover:bg-blue-600"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Create Account
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
