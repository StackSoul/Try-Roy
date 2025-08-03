import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Brain, BookOpen, FileText, Clock, CheckCircle, Trash2, Eye, X } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState } from "react";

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

export default function SubjectContentDetail() {
  const { subjectId } = useParams<{ subjectId: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedContent, setSelectedContent] = useState<SavedContent | null>(null);

  // Delete content mutation
  const deleteContentMutation = useMutation({
    mutationFn: async (contentId: number) => {
      return apiRequest(`/api/saved-content/${contentId}`, {
        method: 'DELETE'
      });
    },
    onSuccess: () => {
      // Invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/subjects', subjectId, 'saved-content'] });
      queryClient.invalidateQueries({ queryKey: ['/api/saved-content'] });
      
      toast({
        title: "Content deleted",
        description: "The content has been removed from your library.",
      });
    },
    onError: (error) => {
      console.error('Error deleting content:', error);
      toast({
        title: "Delete failed",
        description: "Failed to delete the content. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleDeleteContent = async (contentId: number, contentTitle: string) => {
    if (confirm(`Are you sure you want to delete "${contentTitle}"? This action cannot be undone.`)) {
      deleteContentMutation.mutate(contentId);
    }
  };

  // Fetch saved content for this specific subject
  const { data: savedContentData, isLoading: contentLoading } = useQuery({
    queryKey: ['/api/subjects', subjectId, 'saved-content'],
    queryFn: async () => {
      const response = await fetch(`/api/subjects/${subjectId}/saved-content`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch saved content');
      return response.json();
    },
    enabled: !!subjectId
  });

  // Fetch subject details
  const { data: subjectData, isLoading: subjectLoading } = useQuery({
    queryKey: ['/api/subjects', subjectId],
    queryFn: async () => {
      const response = await fetch(`/api/subjects/${subjectId}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch subject');
      return response.json();
    },
    enabled: !!subjectId
  });

  // Fetch SAI details for subject
  const { data: saiData } = useQuery({
    queryKey: ['/api/sais', subjectData?.subject?.saiId],
    queryFn: async () => {
      const response = await fetch(`/api/sais/${subjectData.subject.saiId}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch SAI');
      return response.json();
    },
    enabled: !!subjectData?.subject?.saiId
  });

  const savedContent: SavedContent[] = savedContentData?.savedContent || [];
  const subject: Subject = subjectData?.subject;
  const sai: Sai = saiData?.sai;

  // Group content by type
  const quizzes = savedContent.filter(c => c.contentType === 'quiz');
  const flashcards = savedContent.filter(c => c.contentType === 'flashcards');
  const notes = savedContent.filter(c => c.contentType === 'notes');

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

  // Content viewer components
  const QuizViewer = ({ content }: { content: SavedContent }) => (
    <ScrollArea className="h-[600px] w-full">
      <div className="space-y-6 p-4">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{content.title}</h2>
          <Badge className="bg-purple-100 text-purple-800">Quiz</Badge>
        </div>
        
        {content.content?.questions?.map((question: any, index: number) => (
          <Card key={index} className="border-l-4 border-l-purple-500">
            <CardHeader>
              <CardTitle className="text-lg">Question {index + 1}</CardTitle>
              <p className="text-gray-700 font-medium">{question.question}</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Options:</h4>
                  <div className="space-y-2">
                    {question.options?.map((option: string, optIndex: number) => (
                      <div 
                        key={optIndex} 
                        className={`p-2 rounded ${
                          optIndex === question.correctAnswer 
                            ? 'bg-green-100 border-2 border-green-500 text-green-800' 
                            : 'bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <span className="font-medium">{String.fromCharCode(65 + optIndex)})</span> {option}
                        {optIndex === question.correctAnswer && (
                          <span className="ml-2 text-green-600 font-semibold">✓ Correct Answer</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                
                {question.explanation && (
                  <div className="bg-blue-50 p-3 rounded border-l-4 border-l-blue-500">
                    <h4 className="font-semibold text-blue-800 mb-1">Explanation:</h4>
                    <p className="text-blue-700">{question.explanation}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </ScrollArea>
  );

  const FlashcardViewer = ({ content }: { content: SavedContent }) => (
    <ScrollArea className="h-[600px] w-full">
      <div className="space-y-4 p-4">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{content.title}</h2>
          <Badge className="bg-blue-100 text-blue-800">Flashcards</Badge>
        </div>
        
        {content.content?.cards?.map((card: any, index: number) => (
          <Card key={index} className="border-l-4 border-l-blue-500">
            <CardHeader>
              <CardTitle className="text-lg">Card {index + 1}</CardTitle>
              {card.category && (
                <Badge variant="outline" className="w-fit">{card.category}</Badge>
              )}
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded">
                  <h4 className="font-semibold text-blue-800 mb-2">Front:</h4>
                  <p className="text-blue-700">{card.front}</p>
                </div>
                <div className="bg-green-50 p-4 rounded">
                  <h4 className="font-semibold text-green-800 mb-2">Back:</h4>
                  <p className="text-green-700">{card.back}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </ScrollArea>
  );

  const NotesViewer = ({ content }: { content: SavedContent }) => {
    // Check if this is a manual note (has html/text structure) or AI-generated study notes
    const isManualNote = content.metadata?.isManualNote || (content.content?.html && content.content?.text);
    
    return (
      <ScrollArea className="h-[600px] w-full">
        <div className="space-y-6 p-4">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{content.title}</h2>
            <div className="flex items-center justify-center gap-2">
              <Badge className="bg-green-100 text-green-800">
                {isManualNote ? 'Manual Notes' : 'Study Notes'}
              </Badge>
              {content.metadata?.createdAt && (
                <Badge variant="outline" className="text-xs">
                  Created: {format(new Date(content.metadata.createdAt), 'MMM dd, yyyy')}
                </Badge>
              )}
              {content.metadata?.updatedAt && (
                <Badge variant="outline" className="text-xs">
                  Updated: {format(new Date(content.metadata.updatedAt), 'MMM dd, yyyy')}
                </Badge>
              )}
            </div>
          </div>
          
          {isManualNote ? (
            // Manual notes display with HTML content
            <Card className="border-l-4 border-l-green-500">
              <CardHeader>
                <CardTitle className="text-lg text-green-800">Note Content</CardTitle>
              </CardHeader>
              <CardContent>
                <div 
                  className="prose prose-lg max-w-none"
                  dangerouslySetInnerHTML={{ __html: content.content.html }}
                />
              </CardContent>
            </Card>
          ) : (
            // AI-generated study notes display
            <>
              {/* Summary Section */}
              {content.content?.summary && (
                <Card className="border-l-4 border-l-green-500">
                  <CardHeader>
                    <CardTitle className="text-lg text-green-800">Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700 leading-relaxed">{content.content.summary}</p>
                  </CardContent>
                </Card>
              )}
              
              {/* Key Points Section */}
              {content.content?.keyPoints && content.content.keyPoints.length > 0 && (
                <Card className="border-l-4 border-l-blue-500">
                  <CardHeader>
                    <CardTitle className="text-lg text-blue-800">Key Points</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {content.content.keyPoints.map((point: string, index: number) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-blue-600 font-bold mt-1">•</span>
                          <span className="text-gray-700">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
              
              {/* Concepts Section */}
              {content.content?.concepts && content.content.concepts.length > 0 && (
                <Card className="border-l-4 border-l-purple-500">
                  <CardHeader>
                    <CardTitle className="text-lg text-purple-800">Key Concepts</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {content.content.concepts.map((concept: any, index: number) => (
                        <div key={index} className="bg-purple-50 p-4 rounded">
                          <h4 className="font-semibold text-purple-800 mb-2">{concept.term}</h4>
                          <p className="text-purple-700">{concept.definition}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </ScrollArea>
    );
  };

  const renderQuizCard = (content: SavedContent) => (
    <Card key={content.id} className="hover:shadow-lg transition-shadow cursor-pointer">
      <div onClick={() => setSelectedContent(content)}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4" />
              <Badge className={getContentColor(content.contentType)}>
                Quiz
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-sm text-gray-500">
                {format(new Date(content.createdAt), 'MMM d, yyyy')}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteContent(content.id, content.title);
                }}
                disabled={deleteContentMutation.isPending}
                className="h-8 w-8 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <CardTitle className="text-lg line-clamp-2">{content.title}</CardTitle>
          <CardDescription className="flex items-center gap-1 text-sm">
            <Clock className="h-3 w-3" />
            Last accessed {format(new Date(content.lastAccessed), 'MMM d, yyyy')}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-2">
            {content.content?.questions && (
              <p className="text-sm text-gray-600">
                <strong>{content.content.questions.length}</strong> questions
              </p>
            )}
            {content.metadata?.score && (
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-sm text-green-600">
                  Best Score: {content.metadata.score}%
                </span>
              </div>
            )}
            {content.metadata?.totalQuestions && (
              <p className="text-sm text-gray-600">
                Total Questions: {content.metadata.totalQuestions}
              </p>
            )}
            <div className="flex items-center gap-1 text-blue-600 text-sm font-medium pt-2">
              <Eye className="h-3 w-3" />
              Click to view content
            </div>
          </div>
        </CardContent>
      </div>
    </Card>
  );

  const renderFlashcardCard = (content: SavedContent) => (
    <Card key={content.id} className="hover:shadow-lg transition-shadow cursor-pointer">
      <div onClick={() => setSelectedContent(content)}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              <Badge className={getContentColor(content.contentType)}>
                Flashcards
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-sm text-gray-500">
                {format(new Date(content.createdAt), 'MMM d, yyyy')}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteContent(content.id, content.title);
                }}
                disabled={deleteContentMutation.isPending}
                className="h-8 w-8 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <CardTitle className="text-lg line-clamp-2">{content.title}</CardTitle>
          <CardDescription className="flex items-center gap-1 text-sm">
            <Clock className="h-3 w-3" />
            Last accessed {format(new Date(content.lastAccessed), 'MMM d, yyyy')}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-2">
            {content.content?.cards && (
              <p className="text-sm text-gray-600">
                <strong>{content.content.cards.length}</strong> flashcards
              </p>
            )}
            {content.metadata?.totalCards && (
              <p className="text-sm text-gray-600">
                Total Cards: {content.metadata.totalCards}
              </p>
            )}
            {content.content?.cards && content.content.cards.length > 0 && (
              <div className="text-xs text-gray-500">
                <p>Categories: {[...new Set(content.content.cards.map((card: any) => card.category))].join(', ')}</p>
              </div>
            )}
            <div className="flex items-center gap-1 text-blue-600 text-sm font-medium pt-2">
              <Eye className="h-3 w-3" />
              Click to view content
            </div>
          </div>
        </CardContent>
      </div>
    </Card>
  );

  const renderNotesCard = (content: SavedContent) => {
    const isManualNote = content.metadata?.isManualNote || (content.content?.html && content.content?.text);
    
    return (
      <Card key={content.id} className="hover:shadow-lg transition-shadow cursor-pointer">
        <div onClick={() => setSelectedContent(content)}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <Badge className={getContentColor(content.contentType)}>
                  {isManualNote ? 'Manual Notes' : 'Study Notes'}
                </Badge>
                {content.metadata?.updatedAt && (
                  <Badge variant="outline" className="text-xs">
                    Updated
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <div className="text-sm text-gray-500">
                  {content.metadata?.updatedAt ? 
                    format(new Date(content.metadata.updatedAt), 'MMM d, yyyy') :
                    format(new Date(content.createdAt), 'MMM d, yyyy')
                  }
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteContent(content.id, content.title);
                  }}
                  disabled={deleteContentMutation.isPending}
                  className="h-8 w-8 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <CardTitle className="text-lg line-clamp-2">{content.title}</CardTitle>
            <CardDescription className="flex items-center gap-1 text-sm">
              <Clock className="h-3 w-3" />
              {content.metadata?.createdAt && content.metadata?.updatedAt ? 
                `Created: ${format(new Date(content.metadata.createdAt), 'MMM d, yyyy')} • Last accessed: ${format(new Date(content.lastAccessed), 'MMM d, yyyy')}` :
                `Last accessed: ${format(new Date(content.lastAccessed), 'MMM d, yyyy')}`
              }
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <div className="space-y-2">
              {isManualNote ? (
                // Manual notes
                <>
                  {content.metadata?.wordCount && (
                    <p className="text-sm text-gray-600">
                      <strong>{content.metadata.wordCount}</strong> words
                    </p>
                  )}
                  {content.content?.text && (
                    <p className="text-xs text-gray-500 line-clamp-2">
                      {content.content.text.substring(0, 150)}...
                    </p>
                  )}
                </>
              ) : (
                // AI-generated study notes
                <>
                  {content.content?.keyPoints && (
                    <p className="text-sm text-gray-600">
                      <strong>{content.content.keyPoints.length}</strong> key points
                    </p>
                  )}
                  {content.content?.concepts && (
                    <p className="text-sm text-gray-600">
                      <strong>{content.content.concepts.length}</strong> concepts
                    </p>
                  )}
                  {content.content?.summary && (
                    <p className="text-xs text-gray-500 line-clamp-2">
                      {content.content.summary}
                    </p>
                  )}
                </>
              )}
              <div className="flex items-center gap-1 text-blue-600 text-sm font-medium pt-2">
                <Eye className="h-3 w-3" />
                Click to view content
              </div>
            </div>
          </CardContent>
        </div>
      </Card>
    );
  };

  if (contentLoading || subjectLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading content details...</p>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!subject) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <h3 className="text-xl font-semibold text-gray-700 mb-2">Subject not found</h3>
            <p className="text-gray-500 mb-6">The subject you're looking for doesn't exist.</p>
            <Link href="/content-library">
              <Button>Back to Content Library</Button>
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <Link href="/content-library">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Content Library
            </Button>
          </Link>
          
          <div className="flex items-center gap-3 mb-2">
            {sai && (
              <div 
                className="w-6 h-6 rounded-full"
                style={{ backgroundColor: sai.color }}
              />
            )}
            <h1 className="text-3xl font-bold text-gray-900">{subject.name}</h1>
          </div>
          <p className="text-gray-600">{subject.description}</p>
          <div className="mt-4">
            <Badge variant="outline">
              {savedContent.length} saved item{savedContent.length !== 1 ? 's' : ''}
            </Badge>
          </div>
        </div>

        {/* Content Tabs */}
        {savedContent.length === 0 ? (
          <div className="text-center py-12">
            <Brain className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No saved content yet</h3>
            <p className="text-gray-500 mb-6">
              Start creating educational content in this subject to see it here.
            </p>
            <Link href={`/subject/${subject.id}`}>
              <Button>Go to Subject</Button>
            </Link>
          </div>
        ) : (
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All ({savedContent.length})</TabsTrigger>
              <TabsTrigger value="quiz">Quizzes ({quizzes.length})</TabsTrigger>
              <TabsTrigger value="flashcards">Flashcards ({flashcards.length})</TabsTrigger>
              <TabsTrigger value="notes">Notes ({notes.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {savedContent.map(content => {
                  switch (content.contentType) {
                    case 'quiz': return renderQuizCard(content);
                    case 'flashcards': return renderFlashcardCard(content);
                    case 'notes': return renderNotesCard(content);
                    default: return null;
                  }
                })}
              </div>
            </TabsContent>

            <TabsContent value="quiz" className="mt-6">
              {quizzes.length === 0 ? (
                <div className="text-center py-12">
                  <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No quizzes saved yet</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {quizzes.map(renderQuizCard)}
                </div>
              )}
            </TabsContent>

            <TabsContent value="flashcards" className="mt-6">
              {flashcards.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No flashcards saved yet</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {flashcards.map(renderFlashcardCard)}
                </div>
              )}
            </TabsContent>

            <TabsContent value="notes" className="mt-6">
              {notes.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No notes saved yet</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {notes.map(renderNotesCard)}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
      
      {/* Content Viewer Dialog */}
      <Dialog open={!!selectedContent} onOpenChange={() => setSelectedContent(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Content Details</DialogTitle>
          </DialogHeader>
          
          {selectedContent && (
            <div className="mt-4">
              {selectedContent.contentType === 'quiz' && <QuizViewer content={selectedContent} />}
              {selectedContent.contentType === 'flashcards' && <FlashcardViewer content={selectedContent} />}
              {selectedContent.contentType === 'notes' && <NotesViewer content={selectedContent} />}
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      <Footer />
    </div>
  );
}