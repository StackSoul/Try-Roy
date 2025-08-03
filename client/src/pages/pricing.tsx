import {
  ArrowRight,
  Check,
  Heart,
  Rocket,
  Crown,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Header from "@/components/header";
import Footer from "@/components/footer";

export default function Pricing() {
  const plans = [
    {
      name: "Free",
      price: "Free",
      period: "Forever",
      features: [
        "Talk and get Transcription instantly",
        "Record voice in your browser",
        "Basic text from audio",
        "Download as TXT, PDF, Word files",
        "No credit card needed",
        "Community help and support",
        "Your data stays secure",
      ],
      buttonText: "Get Started Free",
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
        "Enhanced AI capabilities",
        "Chat with your documents",
        "Create study materials",
        "Quiz yourself on any topic",
        "Make flashcards automatically",
        "Generate smart summaries",
        "Turn content into emails",
        "Create custom templates",
        "Mobile-friendly interface",
        "Export in multiple formats",
        "Fast processing speed",
      ],
      buttonText: "Start Free Trial",
      buttonVariant: "default" as const,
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
        "Advanced quiz generation",
        "Comprehensive study tools",
        "Organize with folders",
        "Track your learning progress",
        "Priority customer support",
        "Faster processing speeds",
        "Advanced customization options",
      ],
      buttonText: "Upgrade to Premium",
      buttonVariant: "default" as const,
      popular: true,
    },
    {
      name: "Enterprise",
      price: "Custom",
      period: "Contact us",
      features: [
        "Everything in Premium plan",
        "Unlimited transcription",
        "Maximum AI capabilities",
        "Team collaboration tools",
        "Advanced security features",
        "Analytics and reporting",
        "Custom integrations",
        "Personal account manager",
        "Priority technical support",
        "Custom billing and contracts",
      ],
      buttonText: "Contact Sales",
      buttonVariant: "outline" as const,
      popular: false,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1">
        {/* Pricing Section */}
        <section className="bg-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h1 className="text-4xl font-bold mb-4 text-slate-900">
                Simple Plans for Everyone
              </h1>
              <p className="text-xl text-slate-600 max-w-2xl mx-auto">
                Start free and unlock more powerful features as you need them
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6 max-w-7xl mx-auto">
              {plans
                .sort((a, b) => {
                  const order = {
                    Free: 0,
                    Starter: 1,
                    Premium: 2,
                    Enterprise: 3,
                  };
                  return (
                    order[a.name as keyof typeof order] -
                    order[b.name as keyof typeof order]
                  );
                })
                .map((plan, index) => (
                  <div key={plan.name}>
                    <Card
                      className={`h-full min-h-[550px] lg:min-h-[580px] ${
                        plan.popular
                          ? "bg-blue-600 text-white shadow-lg border-blue-600"
                          : "bg-white border-slate-200 shadow-lg"
                      }`}
                    >
                      {/* Popular badge */}
                      {plan.popular && (
                        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-white text-blue-600 px-3 py-1 rounded-full text-xs font-semibold">
                          Most Popular
                        </div>
                      )}

                      <CardContent className="p-6 lg:p-8 flex flex-col h-full">
                        <div className="text-center mb-6 lg:mb-8">
                          {/* Plan icon */}
                          <div
                            className={`w-12 h-12 lg:w-16 lg:h-16 mx-auto mb-3 lg:mb-4 rounded-xl flex items-center justify-center ${
                              plan.popular
                                ? "bg-white text-blue-600"
                                : "bg-blue-500 text-white"
                            }`}
                          >
                            {plan.name === "Free" && (
                              <Heart className="h-6 w-6 lg:h-8 lg:w-8" />
                            )}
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
                            <li
                              key={featureIndex}
                              className="flex items-center"
                            >
                              <div
                                className={`mr-3 h-4 w-4 lg:h-5 lg:w-5 rounded-full flex items-center justify-center ${
                                  plan.popular
                                    ? "bg-white text-blue-600"
                                    : "bg-green-100"
                                }`}
                              >
                                <Check
                                  className={`h-2.5 w-2.5 lg:h-3 lg:w-3 ${
                                    plan.popular
                                      ? "text-blue-600"
                                      : "text-green-600"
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

                        <div>
                          <Button
                            className={`w-full font-semibold py-2.5 lg:py-3 text-sm lg:text-base ${
                              plan.popular
                                ? "bg-white text-blue-600 hover:bg-gray-50"
                                : "bg-blue-600 text-white hover:bg-blue-700"
                            }`}
                            variant={
                              plan.popular ? "secondary" : plan.buttonVariant
                            }
                            size="lg"
                            onClick={() => {
                              if (plan.name === "Enterprise") {
                                window.location.href = "/contact";
                              } else {
                                // All plans redirect to signup for unauthenticated users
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
      </main>

      <Footer />
    </div>
  );
}
