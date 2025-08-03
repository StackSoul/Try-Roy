import {
  Check,
  Star,
  Sparkles,
  Crown,
  Zap,
  ArrowRight,
  Heart,
  Users,
  Building2,
  Rocket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function PricingSection() {
  const plans = [
    {
      name: "Free",
      price: "$0",
      period: "per month",
      features: [
        "Talk and get Transcription instantly",
        "Record voice in your browser",
        "Basic text from audio",
        "Download as TXT, PDF, Word files",
        "No credit card needed",
        "Community help and support",
        "Your data stays secure",
      ],
      buttonText: "Start Free",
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
        "Works with 15+ file types",
        "AI study tools access",
        "Create quizzes automatically",
        "Generate flashcards from content",
        "Create study notes easily",
        "Chat with your documents",
        "Organize your content library",
        "Manage files in folders",
        "Get summaries with AI",
        "Generate emails from content",
        "Email customer support",
      ],
      buttonText: "Get Starter",
      buttonVariant: "outline" as const,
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
        "multiple audio & video formats",
        "Advanced study features",
        "Custom note templates",
        "Detailed progress tracking",
        "Faster processing speed",
        "Priority customer support",
      ],
      buttonText: "Get Premium",
      buttonVariant: "default" as const,
      popular: true,
    },
    {
      name: "Enterprise",
      price: "Custom",
      period: "pricing",
      features: [
        "Unlimited transcription",
        "Unlimited AI features",
        "Team collaboration tools",
        "Connect with other apps",
        "Business analytics dashboard",
        "Personal account manager",
        "Custom AI training",
        "24/7 phone support",
        "Service level guarantee",
        "Enterprise security",
      ],
      buttonText: "Contact Sales",
      buttonVariant: "outline" as const,
      popular: false,
    },
  ];

  return (
    <section
      id="subscription"
      className="bg-gradient-to-br from-white via-purple-50/20 to-blue-50/20 py-20 relative overflow-hidden"
    >
      {/* Background decorative elements */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-purple-400/10 to-transparent rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-72 h-72 bg-gradient-to-tr from-blue-400/10 to-transparent rounded-full blur-3xl"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-slate-900 via-purple-800 to-blue-800 bg-clip-text text-transparent">
            Simple Plans for Everyone
          </h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Start free and unlock more powerful features as you need them
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {plans
            .sort((a, b) => {
              const order = { Free: 0, Starter: 1, Premium: 2, Enterprise: 3 };
              return (
                order[a.name as keyof typeof order] -
                order[b.name as keyof typeof order]
              );
            })
            .map((plan, index) => (
              <div
                key={plan.name}
                className={`group hover:-translate-y-1 transition-all duration-300 ${plan.popular ? "lg:scale-[1.02]" : ""}`}
              >
                <Card
                  className={`relative overflow-hidden h-full min-h-[550px] lg:min-h-[580px] transition-all duration-500 ${
                    plan.popular
                      ? "bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white shadow-2xl border-0 ring-2 ring-blue-500/50"
                      : "bg-white/80 backdrop-blur-sm border-slate-200/60 hover:shadow-2xl"
                  }`}
                >
                  {/* Background for popular plan */}
                  {plan.popular && (
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20" />
                  )}

                  {/* Hover gradient overlay for non-popular plans */}
                  {!plan.popular && (
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-50/0 to-purple-50/0 group-hover:from-blue-50/70 group-hover:to-purple-50/70 transition-all duration-500"></div>
                  )}

                  <CardContent className="p-6 lg:p-8 relative z-10 flex flex-col h-full">
                    <div className="text-center mb-6 lg:mb-8">
                      {/* Plan icon */}
                      <div
                        className={`w-12 h-12 lg:w-16 lg:h-16 mx-auto mb-3 lg:mb-4 rounded-2xl flex items-center justify-center shadow-lg hover:scale-110 hover:rotate-1 transition-transform duration-300 ${
                          plan.popular
                            ? "bg-white text-blue-600"
                            : "bg-gradient-to-br from-blue-500 to-purple-600 text-white"
                        }`}
                      >
                        {plan.name === "Free" && <Heart className="h-6 w-6 lg:h-8 lg:w-8" />}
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
                        <li key={featureIndex} className="flex items-center">
                          <div
                            className={`mr-3 h-4 w-4 lg:h-5 lg:w-5 rounded-full flex items-center justify-center hover:scale-125 transition-transform duration-200 ${
                              plan.popular
                                ? "bg-white text-blue-600"
                                : "bg-emerald-100"
                            }`}
                          >
                            <Check
                              className={`h-2.5 w-2.5 lg:h-3 lg:w-3 ${
                                plan.popular
                                  ? "text-blue-600"
                                  : "text-emerald-600"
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

                    <div className="hover:scale-[1.02] active:scale-[0.98] transition-transform duration-200">
                      <Button
                        className={`w-full font-semibold py-2.5 lg:py-3 text-sm lg:text-base transition-all duration-300 ${
                          plan.popular
                            ? "bg-white text-blue-600 hover:bg-blue-50 shadow-lg"
                            : "group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 group-hover:text-white"
                        }`}
                        variant={
                          plan.popular ? "secondary" : plan.buttonVariant
                        }
                        size="lg"
                        onClick={() => {
                          if (plan.name === "Free") {
                            window.location.href = "/signup";
                          } else if (plan.name === "Enterprise") {
                            window.location.href = "/contact";
                          } else {
                            // For paid plans, redirect to signup with plan information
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
  );
}
