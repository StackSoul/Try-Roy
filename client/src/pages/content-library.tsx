import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Brain, BookOpen, FileText, Clock, Trash2, Eye, ArrowLeft, Home } from "lucide-react";
import { format } from "date-fns";

interface SavedContent {
  id: number;
  subjectId: number;
  userId: number;
  contentType: 'quiz' | 'flashcards' | 'notes';
  title: string;
  content: any;
  metadata?: any;
  lastAccessed: string;
  createdAt: string;
}

interface Subject {
  id: number;
  saiId: number;
  userId: number;
  name: string;
  description: string;
  createdAt: string;
}

interface Sai {
  id: number;
  name: string;
  description: string;
  color: string;
}

interface SavedContentWithSubject extends SavedContent {
  subject?: Subject;
  sai?: Sai;
}

export default function ContentLibrary() {
  // Fetch user's subjects
  const { data: subjectsData, isLoading: subjectsLoading } = useQuery({
    queryKey: ['/api/subjects'],
    queryFn: async () => {
      const response = await fetch('/api/subjects');
      if (!response.ok) throw new Error('Failed to fetch subjects');
      return response.json();
    }
  });

  // Fetch user's SAIs to get full context
  const { data: saisData } = useQuery({
    queryKey: ['/api/sais'],
    queryFn: async () => {
      const response = await fetch('/api/sais');
      if (!response.ok) throw new Error('Failed to fetch SAIs');
      return response.json();
    }
  });

  // Fetch all saved content to count content per subject
  const { data: savedContentData } = useQuery({
    queryKey: ['/api/saved-content'],
    queryFn: async () => {
      const response = await fetch('/api/saved-content', {
        credentials: 'include'
      });
      if (!response.ok) {
        if (response.status === 401) {
          return { savedContent: [] }; // Return empty array if not authenticated
        }
        throw new Error('Failed to fetch saved content');
      }
      return response.json();
    }
  });

  const subjects: Subject[] = subjectsData?.subjects || [];
  const sais: Sai[] = saisData?.sais || [];
  const savedContent: SavedContent[] = savedContentData?.savedContent || [];


  // Group subjects by SAI and calculate content counts
  const subjectsBySai = subjects.reduce((acc, subject) => {
    const sai = sais.find(s => s.id === subject.saiId);
    const saiName = sai?.name || 'Unknown SAI';
    
    // Count content for this subject
    const subjectContent = savedContent.filter(content => content.subjectId === subject.id);
    const contentCounts = {
      quiz: subjectContent.filter(c => c.contentType === 'quiz').length,
      flashcards: subjectContent.filter(c => c.contentType === 'flashcards').length,
      notes: subjectContent.filter(c => c.contentType === 'notes').length,
      total: subjectContent.length
    };

    // Only include subjects that have saved content
    if (contentCounts.total > 0) {
      if (!acc[saiName]) {
        acc[saiName] = { sai, subjects: [] };
      }
      acc[saiName].subjects.push({ ...subject, contentCounts });
    }
    
    return acc;
  }, {} as Record<string, { sai?: Sai; subjects: (Subject & { contentCounts: any })[] }>);



  const getContentIcon = (type: string) => {
    switch (type) {
      case 'quiz': return <Brain className="h-4 w-4" />;
      case 'flashcards': return <BookOpen className="h-4 w-4" />;
      case 'notes': return <FileText className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const getContentColor = (type: string) => {
    switch (type) {
      case 'quiz': return 'bg-purple-100 text-purple-800';
      case 'flashcards': return 'bg-blue-100 text-blue-800';
      case 'notes': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (subjectsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col">
        <Header />
        <div className="container mx-auto px-4 py-8 flex-1">
          {/* Back to Dashboard Button */}
          <div className="mb-6">
            <Link href="/">
              <Button variant="outline" className="inline-flex items-center">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
          
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading your content library...</p>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col">
      <Header />
      
      <div className="container mx-auto px-4 py-8 flex-1">
        <div className="mb-8">
          {/* Back to Dashboard Button */}
          <div className="mb-6">
            <Link href="/">
              <Button variant="outline" className="inline-flex items-center">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Content Library</h1>
          <p className="text-gray-600">Access and manage all your saved educational content</p>
        </div>

        {/* Subject Cards Display */}
        {Object.keys(subjectsBySai).length === 0 ? (
          <div className="text-center py-12">
            <Brain className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No saved content yet</h3>
            <p className="text-gray-500 mb-6">
              Start creating quizzes, flashcards, and notes in your subjects to build your content library.
            </p>
            <Link href="/learning-platform">
              <Button>Go to Learning Platform</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(subjectsBySai).map(([saiName, { sai, subjects: saiSubjects }]) => (
              <div key={saiName}>
                <h2 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <div 
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: sai?.color || '#3b82f6' }}
                  />
                  {saiName}
                  <Badge variant="secondary" className="ml-2">
                    {saiSubjects.length} subject{saiSubjects.length !== 1 ? 's' : ''}
                  </Badge>
                </h2>
                
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
                  {saiSubjects.map(subject => (
                    <Link key={subject.id} href={`/content-detail/${subject.id}`}>
                      <Card className="hover:shadow-lg transition-all duration-200 cursor-pointer hover:scale-105 h-48">
                        <CardHeader className="pb-3 h-full">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-lg font-semibold text-gray-900 mb-2">
                                {subject.name}
                              </CardTitle>
                              <CardDescription className="text-sm text-gray-600 mb-3">
                                {subject.description}
                              </CardDescription>
                            </div>
                          </div>
                          
                          {/* Content counts */}
                          <div className="flex flex-wrap gap-2 mt-3">
                            {subject.contentCounts.quiz > 0 && (
                              <Badge className="bg-purple-100 text-purple-800 text-xs">
                                <Brain className="h-3 w-3 mr-1" />
                                {subject.contentCounts.quiz} Quiz{subject.contentCounts.quiz !== 1 ? 'es' : ''}
                              </Badge>
                            )}
                            {subject.contentCounts.flashcards > 0 && (
                              <Badge className="bg-blue-100 text-blue-800 text-xs">
                                <BookOpen className="h-3 w-3 mr-1" />
                                {subject.contentCounts.flashcards} Flashcard{subject.contentCounts.flashcards !== 1 ? 's' : ''}
                              </Badge>
                            )}
                            {subject.contentCounts.notes > 0 && (
                              <Badge className="bg-green-100 text-green-800 text-xs">
                                <FileText className="h-3 w-3 mr-1" />
                                {subject.contentCounts.notes} Note{subject.contentCounts.notes !== 1 ? 's' : ''}
                              </Badge>
                            )}
                          </div>
                          
                          {/* Last accessed */}
                          <div className="flex items-center gap-1 mt-3 text-xs text-gray-500">
                            <Clock className="h-3 w-3" />
                            Created {format(new Date(subject.createdAt), 'MMM d, yyyy')}
                          </div>
                        </CardHeader>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <Footer />
    </div>
  );
}