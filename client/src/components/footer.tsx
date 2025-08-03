
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import Logo from "@/components/logo";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* Company Info */}
          <div className="md:col-span-1">
            <div className="mb-6">
              <Logo size="md" className="text-white [&_h1]:text-white" />
            </div>
            <p className="text-slate-300 leading-relaxed mb-4">
              Transform your learning with AI-powered transcription, interactive content generation, and smart study tools designed for students, professionals, and lifelong learners.
            </p>
            <p className="text-slate-400 text-sm">
              Trusted by thousands of users worldwide for accurate transcription and intelligent learning experiences.
            </p>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="font-semibold mb-6 text-lg text-white">Product</h4>
            <ul className="space-y-3 text-slate-300">
              <li>
                <Link href="/features" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>All Features</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>Pricing Plans</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>Free Trial</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>Enterprise</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-semibold mb-6 text-lg text-white">Resources</h4>
            <ul className="space-y-3 text-slate-300">
              <li>
                <Link href="/help" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>Help Center</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
              <li>
                <Link href="/community" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>Community</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
              <li>
                <Link href="/status" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>Status</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors duration-200 flex items-center group">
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
                <Link href="/privacy" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>Privacy Policy</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>Terms of Service</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-white transition-colors duration-200 flex items-center group">
                  <span>Create Account</span>
                  <ArrowRight className="h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors duration-200 flex items-center group">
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
              <p className="mt-1">Advanced AI transcription and learning platform.</p>
            </div>
            
            <div className="flex items-center space-x-6 text-slate-400">
              <span className="text-xs">Made with AI for better learning</span>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                <span className="text-xs">System Online</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
