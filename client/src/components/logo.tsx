import { Brain, Sparkles } from "lucide-react";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
  layout?: "horizontal" | "vertical";
}

export default function Logo({ size = "md", showText = true, className = "", layout = "horizontal" }: LogoProps) {
  const sizes = {
    sm: {
      container: "w-6 h-6",
      text: "text-lg",
      brain: "h-3 w-3",
      sparkle: "h-2 w-2"
    },
    md: {
      container: "w-8 h-8",
      text: "text-xl lg:text-2xl",
      brain: "h-4 w-4",
      sparkle: "h-2.5 w-2.5"
    },
    lg: {
      container: "w-20 h-20",
      text: "text-3xl",
      brain: "h-10 w-10",
      sparkle: "h-5 w-5"
    }
  };

  const currentSize = sizes[size];

  if (layout === "vertical") {
    return (
      <div className={`flex flex-col items-center ${className}`}>
        {/* Logo Icon */}
        <div className={`${currentSize.container} bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-xl flex items-center justify-center relative shadow-lg mb-4`}>
          <Brain className={`${currentSize.brain} text-white`} />
          <Sparkles className={`${currentSize.sparkle} text-yellow-300 absolute -top-1 -right-1`} />
        </div>
        
        {/* Brand Text */}
        {showText && (
          <h1 className={`${currentSize.text} font-bold text-slate-900 tracking-tight text-center`}>
            Try Roy
          </h1>
        )}
      </div>
    );
  }

  return (
    <div className={`flex items-center space-x-2 sm:space-x-3 ${className}`}>
      {/* Logo Icon */}
      <div className={`${currentSize.container} bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-xl flex items-center justify-center relative shadow-lg`}>
        <Brain className={`${currentSize.brain} text-white`} />
        <Sparkles className={`${currentSize.sparkle} text-yellow-300 absolute -top-0.5 -right-0.5`} />
      </div>
      
      {/* Brand Text */}
      {showText && (
        <h1 className={`${currentSize.text} font-bold text-slate-900 tracking-tight`}>
          Try Roy
        </h1>
      )}
    </div>
  );
}