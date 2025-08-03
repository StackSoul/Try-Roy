import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  HelpCircle, 
  Loader2, 
  BookOpen, 
  CheckCircle, 
  XCircle,
  RotateCcw,
  Download
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

interface Quiz {
  title: string;
  description: string;
  questions: QuizQuestion[];
  difficulty: string;
  estimatedTime: number;
}

interface QuizGeneratorProps {
  documentId: number;
  documentName: string;
  className?: string;
}

export function QuizGenerator({ documentId, documentName, className = "" }: QuizGeneratorProps) {
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState("medium");
  const [focusAreas, setFocusAreas] = useState("");
  const [generatedQuiz, setGeneratedQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [quizMode, setQuizMode] = useState<'generate' | 'take' | 'results'>('generate');

  const { toast } = useToast();

  const generateMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/aws-s3/documents/${documentId}/generate-quiz`, {
        method: 'POST',
        body: JSON.stringify({
          questionCount,
          difficulty,
          focusAreas: focusAreas ? focusAreas.split(',').map(area => area.trim()) : []
        })
      });
    },
    onSuccess: (data) => {
      setGeneratedQuiz(data.quiz);
      setQuizMode('take');
      setCurrentQuestionIndex(0);
      setUserAnswers([]);
      setShowResults(false);
      
      toast({
        title: "Quiz Generated Successfully",
        description: `Created ${data.quiz.questions.length} questions • Saved as ID: ${data.savedContentId}`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Quiz Generation Failed",
        description: error.message || "Failed to generate quiz",
        variant: "destructive"
      });
    }
  });

  const handleGenerateQuiz = () => {
    generateMutation.mutate();
  };

  const handleAnswerSelect = (answerIndex: number) => {
    const newAnswers = [...userAnswers];
    newAnswers[currentQuestionIndex] = answerIndex;
    setUserAnswers(newAnswers);
  };

  const handleNextQuestion = () => {
    if (generatedQuiz && currentQuestionIndex < generatedQuiz.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      // Quiz completed
      setQuizMode('results');
      setShowResults(true);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const calculateScore = () => {
    if (!generatedQuiz) return { score: 0, total: 0, percentage: 0 };
    
    const correct = userAnswers.reduce((count, answer, index) => {
      return count + (answer === generatedQuiz.questions[index].correctAnswer ? 1 : 0);
    }, 0);

    return {
      score: correct,
      total: generatedQuiz.questions.length,
      percentage: Math.round((correct / generatedQuiz.questions.length) * 100)
    };
  };

  const resetQuiz = () => {
    setQuizMode('generate');
    setGeneratedQuiz(null);
    setCurrentQuestionIndex(0);
    setUserAnswers([]);
    setShowResults(false);
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'easy': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'hard': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  if (quizMode === 'take' && generatedQuiz) {
    const currentQuestion = generatedQuiz.questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / generatedQuiz.questions.length) * 100;

    return (
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-blue-500" />
              <CardTitle>{generatedQuiz.title}</CardTitle>
            </div>
            <Badge variant="outline" className={getDifficultyColor(generatedQuiz.difficulty)}>
              {generatedQuiz.difficulty}
            </Badge>
          </div>
          <CardDescription>{generatedQuiz.description}</CardDescription>
          
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Question {currentQuestionIndex + 1} of {generatedQuiz.questions.length}</span>
              <span>{Math.round(progress)}% Complete</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Question */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">{currentQuestion.question}</h3>
            
            {/* Answer Options */}
            <div className="space-y-2">
              {currentQuestion.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(index)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    userAnswers[currentQuestionIndex] === index
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      userAnswers[currentQuestionIndex] === index
                        ? 'border-blue-500 bg-blue-500'
                        : 'border-gray-300'
                    }`}>
                      {userAnswers[currentQuestionIndex] === index && (
                        <div className="w-full h-full rounded-full bg-white scale-50" />
                      )}
                    </div>
                    <span>{option}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={handlePreviousQuestion}
              disabled={currentQuestionIndex === 0}
            >
              Previous
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={resetQuiz}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Start Over
              </Button>
              <Button
                onClick={handleNextQuestion}
                disabled={userAnswers[currentQuestionIndex] === undefined}
              >
                {currentQuestionIndex === generatedQuiz.questions.length - 1 ? 'Finish Quiz' : 'Next'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (quizMode === 'results' && generatedQuiz) {
    const { score, total, percentage } = calculateScore();

    return (
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <CardTitle>Quiz Results</CardTitle>
          </div>
          <CardDescription>Your performance on "{generatedQuiz.title}"</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Score Summary */}
          <div className="text-center space-y-4">
            <div className="text-4xl font-bold">
              <span className={percentage >= 70 ? 'text-green-600' : percentage >= 50 ? 'text-yellow-600' : 'text-red-600'}>
                {percentage}%
              </span>
            </div>
            <p className="text-lg">
              You scored {score} out of {total} questions correctly
            </p>
          </div>

          {/* Detailed Results */}
          <div className="space-y-4">
            {generatedQuiz.questions.map((question, index) => {
              const userAnswer = userAnswers[index];
              const isCorrect = userAnswer === question.correctAnswer;

              return (
                <div key={index} className="p-4 border rounded-lg">
                  <div className="flex items-start gap-3">
                    {isCorrect ? (
                      <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500 mt-0.5" />
                    )}
                    <div className="flex-1 space-y-2">
                      <h4 className="font-medium">{question.question}</h4>
                      <div className="text-sm space-y-1">
                        <p className={isCorrect ? 'text-green-600' : 'text-red-600'}>
                          Your answer: {question.options[userAnswer]}
                        </p>
                        {!isCorrect && (
                          <p className="text-green-600">
                            Correct answer: {question.options[question.correctAnswer]}
                          </p>
                        )}
                        {question.explanation && (
                          <p className="text-gray-600 italic">{question.explanation}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button onClick={resetQuiz} className="flex-1">
              Generate New Quiz
            </Button>
            <Button variant="outline" onClick={() => setQuizMode('take')}>
              Retake Quiz
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-blue-500" />
          <CardTitle>Quiz Generator</CardTitle>
          <Badge variant="outline">Phase 2</Badge>
        </div>
        <CardDescription>
          Generate an interactive quiz from "{documentName}" to test your understanding.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Quiz Configuration */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="questionCount">Number of Questions</Label>
            <Select value={questionCount.toString()} onValueChange={(value) => setQuestionCount(parseInt(value))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 20 }, (_, i) => i + 1).map(num => (
                  <SelectItem key={num} value={num.toString()}>{num} questions</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="difficulty">Difficulty Level</Label>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="focusAreas">Focus Areas (Optional)</Label>
          <Input
            id="focusAreas"
            placeholder="e.g., introduction, methodology, conclusions (comma-separated)"
            value={focusAreas}
            onChange={(e) => setFocusAreas(e.target.value)}
          />
        </div>

        {/* Generate Button */}
        <Button 
          onClick={handleGenerateQuiz}
          disabled={generateMutation.isPending}
          className="w-full"
        >
          {generateMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generating Quiz...
            </>
          ) : (
            <>
              <BookOpen className="h-4 w-4 mr-2" />
              Generate Quiz
            </>
          )}
        </Button>

        {/* Info */}
        <Alert>
          <HelpCircle className="h-4 w-4" />
          <AlertDescription>
            AI will analyze the document content and create {questionCount} {difficulty} difficulty questions.
            The quiz will be saved to your library for future reference.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}