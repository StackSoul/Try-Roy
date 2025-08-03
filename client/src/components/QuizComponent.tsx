import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";
import { Target, RefreshCw, X, CheckCircle, XCircle, Plus } from "lucide-react";
import { useSaveContent } from "@/hooks/useSaveContent";

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

interface QuizData {
  title: string;
  questions: QuizQuestion[];
  totalQuestions: number;
}

interface DocumentType {
  id: number;
  subjectId: number;
  userId: number;
  filename: string;
  originalName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  processingStatus: string;
  createdAt: string;
}

interface QuizComponentProps {
  subjectId: number;
  quizData?: QuizData | null;
  documents?: DocumentType[];
}

export default function QuizComponent({
  subjectId,
  quizData,
  documents = [],
}: QuizComponentProps) {
  // Core quiz state
  const [quiz, setQuiz] = useState<QuizData | null>(quizData || null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [score, setScore] = useState(0);

  // UI state
  const [showResult, setShowResult] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [isExited, setIsExited] = useState(false);

  // Quiz session state
  const [quizSessions, setQuizSessions] = useState(0);
  const [bestScore, setBestScore] = useState(0);

  const queryClient = useQueryClient();
  const saveContentMutation = useSaveContent();

  // Generate Quiz Mutation
  const generateQuizMutation = useMutation({
    mutationFn: async ({
      numberOfQuestions,
      clearCache,
    }: {
      numberOfQuestions?: number;
      clearCache?: boolean;
    }) => {
      const url = `/api/subjects/${subjectId}/generate-quiz`;
      return await apiRequest(url, {
        method: "POST",
        body: JSON.stringify({ numberOfQuestions, clearCache }),
      });
    },
    onSuccess: (data: QuizData) => {
      console.log("Quiz generated successfully:", data);

      if (
        !data ||
        !data.questions ||
        !Array.isArray(data.questions) ||
        data.questions.length === 0
      ) {
        toast({
          title: "Quiz Generation Error",
          description:
            "No questions were generated. Please check your documents and try again.",
          variant: "destructive",
        });
        return;
      }

      // Set the new quiz
      setQuiz(data);
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
      setShowResult(false);
      setAnswers(new Array(data.totalQuestions).fill(null));
      setScore(0);
      setShowFeedback(false);
      setShowExplanation(false);
      setIsExited(false);

      // Auto-save to content library
      saveContentMutation.mutate({
        subjectId,
        contentType: "quiz",
        title: data.title,
        content: data,
        metadata: {
          totalQuestions: data.totalQuestions,
          generatedAt: new Date().toISOString(),
        },
      });

      toast({
        title: "Quiz Generated!",
        description: `${data.totalQuestions} questions ready`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to generate quiz",
        description:
          error.message ||
          "Please ensure you have uploaded documents and try again",
        variant: "destructive",
      });
    },
  });

  // Generate More Questions Mutation
  const generateMoreMutation = useMutation({
    mutationFn: async () => {
      const url = `/api/subjects/${subjectId}/generate-quiz`;
      return await apiRequest(url, {
        method: "POST",
        body: JSON.stringify({ numberOfQuestions: 10, clearCache: false }),
      });
    },
    onSuccess: (data: QuizData) => {
      if (!quiz || !data || !data.questions) return;

      // Add new questions to existing quiz
      const newQuestions = data.questions.slice(quiz.questions.length);
      const updatedQuiz = {
        ...quiz,
        questions: [...quiz.questions, ...newQuestions],
        totalQuestions: quiz.questions.length + newQuestions.length,
      };

      setQuiz(updatedQuiz);
      setAnswers((prev) => [
        ...prev,
        ...new Array(newQuestions.length).fill(null),
      ]);

      // Auto-save updated quiz
      saveContentMutation.mutate({
        subjectId,
        contentType: "quiz",
        title: updatedQuiz.title,
        content: updatedQuiz,
        metadata: {
          totalQuestions: updatedQuiz.totalQuestions,
          generatedAt: new Date().toISOString(),
          isAddedContent: true,
          newQuestionsAdded: newQuestions.length,
        },
        updateExisting: true,
      });

      toast({
        title: "More Questions Added!",
        description: `${newQuestions.length} new questions added (${updatedQuiz.totalQuestions} total)`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to generate more questions",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  // Event Handlers
  const handleGenerateQuiz = () => {
    if (!documents || documents.length === 0) {
      toast({
        title: "No documents found",
        description:
          "Please upload documents to the Knowledge Base first before generating a quiz.",
        variant: "destructive",
      });
      return;
    }
    generateQuizMutation.mutate({ clearCache: true });
  };

  const handleGenerateMore = () => {
    if (!quiz) return;
    generateMoreMutation.mutate();
  };

  const handleNewQuiz = () => {
    // Clear all cache and start completely fresh
    queryClient.removeQueries({
      queryKey: ["/api/subjects", subjectId, "generate-quiz"],
    });

    setQuiz(null);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setAnswers([]);
    setScore(0);
    setShowFeedback(false);
    setShowExplanation(false);
    setIsExited(false);

    toast({
      title: "Ready for New Quiz",
      description: "Click Generate Quiz to create fresh questions.",
    });
  };

  const handleExitQuiz = () => {
    const message = quiz
      ? "Are you sure you want to exit the quiz? All progress will be lost."
      : "Exit quiz interface?";

    if (confirm(message)) {
      // Clear quiz state and return to quiz generator
      setQuiz(null);
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
      setShowResult(false);
      setAnswers([]);
      setScore(0);
      setShowFeedback(false);
      setShowExplanation(false);
      setIsExited(false);

      toast({
        title: "Quiz Exited",
        description: "Ready to generate a new quiz.",
      });
    }
  };

  const handleAnswerSelect = (answerIndex: number) => {
    setSelectedAnswer(answerIndex);
  };

  const handleSubmitAnswer = () => {
    if (selectedAnswer === null || !quiz) return;

    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = selectedAnswer;
    setAnswers(newAnswers);

    const currentQ = quiz.questions[currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQ.correctAnswer;

    if (isCorrect) {
      setScore(score + 1);
    }

    setShowFeedback(true);
  };

  const handleNextQuestion = () => {
    setShowFeedback(false);
    setShowExplanation(false);

    if (currentQuestionIndex < quiz!.totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(null);
    } else {
      finishQuiz();
    }
  };

  const handleTryAgain = () => {
    setShowFeedback(false);
    setShowExplanation(false);
    setSelectedAnswer(null);
  };

  const handleViewAnswer = () => {
    setShowExplanation(true);
  };

  const finishQuiz = () => {
    const percentage = Math.round((score / quiz!.totalQuestions) * 100);

    setQuizSessions((prev) => prev + 1);
    if (percentage > bestScore) {
      setBestScore(percentage);
    }

    setShowResult(true);
  };

  // Feedback Popup Component
  const FeedbackPopup = () => {
    if (!showFeedback || !quiz || selectedAnswer === null) return null;

    const currentQuestion = quiz.questions[currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQuestion.correctAnswer;

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <Card
          className={`w-96 mx-4 ${isCorrect ? "border-green-500" : "border-red-500"}`}
        >
          <CardHeader
            className={`text-center ${isCorrect ? "bg-green-50" : "bg-red-50"}`}
          >
            <div className="flex items-center justify-center mb-2">
              {isCorrect ? (
                <CheckCircle className="h-12 w-12 text-green-500" />
              ) : (
                <XCircle className="h-12 w-12 text-red-500" />
              )}
            </div>
            <h3
              className={`text-xl font-bold ${isCorrect ? "text-green-700" : "text-red-700"}`}
            >
              {isCorrect ? "Correct!" : "Incorrect"}
            </h3>
          </CardHeader>
          <CardContent className="p-6">
            {(showExplanation || isCorrect) && (
              <>
                <p className="text-gray-700 mb-4">
                  {currentQuestion.explanation}
                </p>
                {!isCorrect && (
                  <p className="text-sm text-gray-600 mb-4">
                    <strong>Correct answer:</strong>{" "}
                    {currentQuestion.options[currentQuestion.correctAnswer]}
                  </p>
                )}
              </>
            )}

            {isCorrect ? (
              <Button
                onClick={handleNextQuestion}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                Continue
              </Button>
            ) : (
              <div className="space-y-3">
                {!showExplanation ? (
                  <div className="flex gap-2">
                    <Button
                      onClick={handleViewAnswer}
                      variant="outline"
                      className="flex-1"
                    >
                      View Answer
                    </Button>
                    <Button
                      onClick={handleTryAgain}
                      variant="outline"
                      className="flex-1"
                    >
                      Try Again
                    </Button>
                    <Button
                      onClick={handleNextQuestion}
                      variant="outline"
                      className="flex-1"
                    >
                      Skip
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button
                      onClick={handleTryAgain}
                      variant="outline"
                      className="flex-1"
                    >
                      Try Again
                    </Button>
                    <Button
                      onClick={handleNextQuestion}
                      className="flex-1 bg-blue-600 hover:bg-blue-700"
                    >
                      Next Question
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  // Show "Quiz Closed" state when exited
  if (isExited) {
    return (
      <div className="h-full bg-gradient-to-br from-gray-50 to-slate-50 rounded-xl p-6 flex items-center justify-center">
        <div className="text-center space-y-6 max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-gray-400 to-slate-400 rounded-2xl mx-auto flex items-center justify-center">
            <X className="h-8 w-8 text-white" />
          </div>

          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              Quiz Closed
            </h3>
            <p className="text-gray-600">
              Quiz interface has been closed. Click below to start a new quiz
              session.
            </p>
          </div>

          <Button
            onClick={() => {
              setIsExited(false);
              handleGenerateQuiz();
            }}
            disabled={generateQuizMutation.isPending}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
          >
            <Target className="h-4 w-4 mr-2" />
            Start New Quiz
          </Button>
        </div>
      </div>
    );
  }

  // Show quiz results
  if (showResult && quiz) {
    const percentage = Math.round((score / quiz.totalQuestions) * 100);

    return (
      <div className="h-full bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6">
        <div className="text-center space-y-6">
          <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-blue-500 rounded-full mx-auto flex items-center justify-center">
            <CheckCircle className="h-10 w-10 text-white" />
          </div>

          <div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              Quiz Complete!
            </h3>
            <p className="text-4xl font-bold text-blue-600 mb-2">
              {percentage}%
            </p>
            <p className="text-gray-600">
              You scored {score} out of {quiz.totalQuestions} questions
              correctly
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleGenerateMore}
              disabled={generateMoreMutation.isPending}
              className="flex-1"
            >
              {generateMoreMutation.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Adding Questions...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Generate More Questions
                </>
              )}
            </Button>

            <Button
              onClick={handleNewQuiz}
              variant="outline"
              className="flex-1"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              New Quiz
            </Button>

            <Button
              onClick={handleExitQuiz}
              variant="ghost"
              className="flex-1 text-red-600 hover:text-red-700"
            >
              <X className="h-4 w-4 mr-2" />
              Exit Quiz
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Show initial state (no quiz)
  if (!quiz) {
    return (
      <div className="h-full bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6 flex items-center justify-center">
        <div className="text-center space-y-6 max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl mx-auto flex items-center justify-center">
            <Target className="h-8 w-8 text-white" />
          </div>

          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              Interactive Quiz Generator
            </h3>
            <p className="text-gray-600">
              Create personalized MCQ quizzes based on your uploaded documents.
            </p>
          </div>

          <Button
            onClick={handleGenerateQuiz}
            disabled={generateQuizMutation.isPending}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
          >
            {generateQuizMutation.isPending ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Generating Questions...
              </>
            ) : (
              <>
                <Target className="h-4 w-4 mr-2" />
                Generate Quiz
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  // Show quiz questions
  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.totalQuestions) * 100;

  return (
    <div className="h-full flex flex-col">
      <FeedbackPopup />

      {/* Header */}
      <div className="flex-shrink-0 space-y-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">{quiz.title}</h3>
            <p className="text-sm text-gray-600">
              Question {currentQuestionIndex + 1} of {quiz.totalQuestions} |
              Sessions: {quizSessions} | Best: {bestScore}%
            </p>
          </div>
          <Button
            onClick={handleExitQuiz}
            variant="ghost"
            size="sm"
            className="text-red-600"
          >
            <X className="h-4 w-4 mr-2" />
            Exit Quiz
          </Button>
        </div>

        <Progress value={progress} className="w-full" />
      </div>

      {/* Question */}
      <Card className="flex-1 overflow-hidden">
        <CardHeader>
          <h4 className="text-lg font-medium">{currentQuestion.question}</h4>
        </CardHeader>
        <CardContent className="space-y-3">
          {currentQuestion.options.map((option, index) => (
            <Button
              key={index}
              variant={selectedAnswer === index ? "default" : "outline"}
              className="w-full text-left justify-start h-auto p-4"
              onClick={() => handleAnswerSelect(index)}
            >
              <span className="font-medium mr-2">
                {String.fromCharCode(65 + index)}.
              </span>
              {option}
            </Button>
          ))}

          <div className="pt-4 flex gap-3">
            <Button
              onClick={handleSubmitAnswer}
              disabled={selectedAnswer === null}
              className="flex-1"
            >
              Submit Answer
            </Button>

            <Button
              onClick={handleGenerateMore}
              disabled={generateMoreMutation.isPending}
              variant="outline"
            >
              {generateMoreMutation.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Generate more questions
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
