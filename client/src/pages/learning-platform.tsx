import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  Plus,
  BookOpen,
  Trash2,
  GraduationCap,
  Brain,
  Sparkles,
  Library,
  Users,
  Trophy,
  ArrowLeft,
} from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/header";
import Footer from "@/components/footer";

interface Subject {
  id: number;
  saiId: number;
  userId: number;
  name: string;
  description: string;
  createdAt: string;
}

interface SubjectsResponse {
  subjects: Subject[];
}

interface CreateSubjectData {
  name: string;
  description: string;
}

// We'll create subjects under the user's default SAI (automatically created by backend)
const DEFAULT_SAI_ID = 1;

export default function LearningPlatform() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const form = useForm<CreateSubjectData>({
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const { data: subjectsData, isLoading } = useQuery<SubjectsResponse>({
    queryKey: [`/api/sais/${DEFAULT_SAI_ID}/subjects`],
  });

  const createSubjectMutation = useMutation({
    mutationFn: (data: CreateSubjectData) =>
      apiRequest(`/api/sais/${DEFAULT_SAI_ID}/subjects`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/sais/${DEFAULT_SAI_ID}/subjects`],
      });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Success!",
        description: "Subject created successfully",
      });
    },
    onError: (error: any) => {
      console.error("Error creating subject:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create subject",
        variant: "destructive",
      });
    },
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: (subjectId: number) =>
      apiRequest(`/api/subjects/${subjectId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/sais/${DEFAULT_SAI_ID}/subjects`],
      });
      toast({
        title: "Success!",
        description: "Subject deleted successfully",
      });
    },
    onError: (error: any) => {
      console.error("Error deleting subject:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete subject",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateSubjectData) => {
    console.log("Creating subject with data:", data);
    createSubjectMutation.mutate(data);
  };

  const handleDeleteSubject = (subjectId: number) => {
    if (window.confirm("Are you sure you want to delete this subject?")) {
      deleteSubjectMutation.mutate(subjectId);
    }
  };

  const subjects = subjectsData?.subjects || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Header />

      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 py-16">
          {/* Back to Dashboard Button */}
          <div className="flex justify-start mb-8">
            <Link href="/">
              <Button
                variant="outline"
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20 backdrop-blur-sm transition-all duration-300"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 mb-6 animate-fade-in">
              <Sparkles className="h-4 w-4" />
              <span className="text-sm font-medium">
                AI-Powered Learning Platform
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-4 animate-slide-up">
              Your Learning
              <span className="bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">
                {" "}
                Journey
              </span>
            </h1>
            <p className="text-xl text-blue-100 max-w-3xl mx-auto mb-8 animate-slide-up-delay">
              Create personalized subjects, upload documents, and unlock the
              power of AI to enhance your learning experience
            </p>

            {/* Feature Icons */}
            <div className="flex justify-center gap-8 mb-8 animate-fade-in-delay">
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <Brain className="h-6 w-6" />
                </div>
                <span className="text-sm">AI Chat</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <Library className="h-6 w-6" />
                </div>
                <span className="text-sm">Study Materials</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <Trophy className="h-6 w-6" />
                </div>
                <span className="text-sm">Progress Tracking</span>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Elements */}
        <div className="absolute top-20 left-10 w-20 h-20 bg-white/5 rounded-full animate-float"></div>
        <div className="absolute top-40 right-20 w-32 h-32 bg-purple-400/10 rounded-full animate-float-delay"></div>
        <div className="absolute bottom-20 left-1/4 w-16 h-16 bg-blue-400/10 rounded-full animate-float"></div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-12">
        {/* Action Section */}
        <div className="flex items-center justify-between mb-12">
          <div className="animate-slide-in-left">
            <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <GraduationCap className="h-8 w-8 text-blue-600" />
              My Subjects
            </h2>
            <p className="text-gray-600 mt-2">
              Organize your learning materials by subject area
            </p>
          </div>

          <Dialog
            open={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
          >
            <DialogTrigger asChild>
              <Button
                size="lg"
                className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all duration-300 animate-slide-in-right"
              >
                <Plus className="h-5 w-5" />
                Create New Subject
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-blue-600" />
                  Create New Subject
                </DialogTitle>
              </DialogHeader>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium">
                    Subject Name
                  </Label>
                  <Input
                    id="name"
                    placeholder="e.g., Biology, Mathematics, History"
                    className="h-12 transition-all duration-200 focus:ring-2 focus:ring-blue-500"
                    {...form.register("name", {
                      required: "Subject name is required",
                    })}
                  />
                  {form.formState.errors.name && (
                    <p className="text-red-500 text-sm flex items-center gap-1">
                      <span className="w-1 h-1 bg-red-500 rounded-full"></span>
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCreateDialogOpen(false)}
                    className="px-6"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createSubjectMutation.isPending}
                    className="px-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  >
                    {createSubjectMutation.isPending ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        Creating...
                      </div>
                    ) : (
                      "Create Subject"
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Content Section */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-200 rounded"></div>
                    <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : subjects.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <div className="relative">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-32 h-32 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-full animate-pulse"></div>
              </div>
              <div className="relative">
                <BookOpen className="h-16 w-16 text-blue-500 mx-auto mb-6" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">
              Start Your Learning Journey
            </h3>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Create your first subject to begin organizing your study materials
              and unlock AI-powered learning tools
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {subjects.map((subject: Subject, index) => (
              <Card
                key={subject.id}
                className="group hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-0 shadow-lg bg-white/80 backdrop-blur-sm animate-slide-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-110">
                      <BookOpen className="h-7 w-7 text-white" />
                    </div>
                    <button
                      onClick={() => handleDeleteSubject(subject.id)}
                      className="text-gray-400 hover:text-red-500 transition-all duration-200 hover:scale-110 p-2 rounded-full hover:bg-red-50"
                      disabled={deleteSubjectMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors duration-300">
                    {subject.name}
                  </h3>

                  <div className="flex items-center gap-2 text-gray-500 text-sm mb-6">
                    <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                    <span>
                      Created {new Date(subject.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <Link href={`/subject/${subject.id}`}>
                    <Button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-md hover:shadow-lg transition-all duration-300 h-12">
                      <span className="flex items-center gap-2">
                        Open Subject
                        <Brain className="h-4 w-4 group-hover:animate-pulse" />
                      </span>
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
