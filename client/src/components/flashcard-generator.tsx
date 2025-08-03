import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  CreditCard, 
  Loader2, 
  BookOpen, 
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
  Eye,
  EyeOff
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface FlashCard {
  front: string;
  back: string;
  category?: string;
  difficulty?: string;
}

interface FlashcardSet {
  title: string;
  description: string;
  cards: FlashCard[];
  totalCards: number;
  categories: string[];
}

interface FlashcardGeneratorProps {
  documentId: number;
  documentName: string;
  className?: string;
}

export function FlashcardGenerator({ documentId, documentName, className = "" }: FlashcardGeneratorProps) {
  const [cardCount, setCardCount] = useState(10);
  const [focusAreas, setFocusAreas] = useState("");
  const [generatedFlashcards, setGeneratedFlashcards] = useState<FlashcardSet | null>(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [studyMode, setStudyMode] = useState<'generate' | 'study'>('generate');
  const [studiedCards, setStudiedCards] = useState<Set<number>>(new Set());

  const { toast } = useToast();

  const generateMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/aws-s3/documents/${documentId}/generate-flashcards`, {
        method: 'POST',
        body: JSON.stringify({
          cardCount,
          focusAreas: focusAreas ? focusAreas.split(',').map(area => area.trim()) : []
        })
      });
    },
    onSuccess: (data) => {
      setGeneratedFlashcards(data.flashcards);
      setStudyMode('study');
      setCurrentCardIndex(0);
      setShowAnswer(false);
      setStudiedCards(new Set());
      
      toast({
        title: "Flashcards Generated Successfully",
        description: `Created ${data.flashcards.cards.length} flashcards • Saved as ID: ${data.savedContentId}`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Flashcard Generation Failed",
        description: error.message || "Failed to generate flashcards",
        variant: "destructive"
      });
    }
  });

  const handleGenerateFlashcards = () => {
    generateMutation.mutate();
  };

  const handleNextCard = () => {
    if (generatedFlashcards && currentCardIndex < generatedFlashcards.cards.length - 1) {
      setCurrentCardIndex(prev => prev + 1);
      setShowAnswer(false);
    }
  };

  const handlePreviousCard = () => {
    if (currentCardIndex > 0) {
      setCurrentCardIndex(prev => prev - 1);
      setShowAnswer(false);
    }
  };

  const handleToggleAnswer = () => {
    setShowAnswer(prev => !prev);
    if (!showAnswer) {
      setStudiedCards(prev => new Set([...prev, currentCardIndex]));
    }
  };

  const handleShuffle = () => {
    if (generatedFlashcards) {
      const shuffledCards = [...generatedFlashcards.cards].sort(() => Math.random() - 0.5);
      setGeneratedFlashcards(prev => prev ? { ...prev, cards: shuffledCards } : null);
      setCurrentCardIndex(0);
      setShowAnswer(false);
    }
  };

  const resetStudySession = () => {
    setStudyMode('generate');
    setGeneratedFlashcards(null);
    setCurrentCardIndex(0);
    setShowAnswer(false);
    setStudiedCards(new Set());
  };

  const getProgressPercentage = () => {
    if (!generatedFlashcards) return 0;
    return Math.round((studiedCards.size / generatedFlashcards.cards.length) * 100);
  };

  if (studyMode === 'study' && generatedFlashcards) {
    const currentCard = generatedFlashcards.cards[currentCardIndex];
    const progress = ((currentCardIndex + 1) / generatedFlashcards.cards.length) * 100;

    return (
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-blue-500" />
              <CardTitle>{generatedFlashcards.title}</CardTitle>
            </div>
            <Badge variant="outline">
              {studiedCards.size} / {generatedFlashcards.cards.length} studied
            </Badge>
          </div>
          <CardDescription>{generatedFlashcards.description}</CardDescription>
          
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Card {currentCardIndex + 1} of {generatedFlashcards.cards.length}</span>
              <span>{getProgressPercentage()}% studied</span>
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
          {/* Flashcard */}
          <div className="flex justify-center">
            <div 
              className="w-full max-w-md h-64 perspective-1000 cursor-pointer"
              onClick={handleToggleAnswer}
            >
              <div className={`relative w-full h-full transition-transform duration-600 transform-style-preserve-3d ${showAnswer ? 'rotate-y-180' : ''}`}>
                {/* Front of card */}
                <div className="absolute inset-0 w-full h-full backface-hidden bg-white dark:bg-gray-800 border-2 border-blue-500 rounded-lg shadow-lg flex items-center justify-center p-6">
                  <div className="text-center space-y-4">
                    <div className="text-lg font-medium">{currentCard.front}</div>
                    {currentCard.category && (
                      <Badge variant="secondary">{currentCard.category}</Badge>
                    )}
                  </div>
                </div>
                
                {/* Back of card */}
                <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-green-50 dark:bg-green-900/20 border-2 border-green-500 rounded-lg shadow-lg flex items-center justify-center p-6">
                  <div className="text-center space-y-4">
                    <div className="text-lg font-medium">{currentCard.back}</div>
                    {currentCard.difficulty && (
                      <Badge variant="outline">{currentCard.difficulty}</Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card Actions */}
          <div className="text-center space-y-4">
            <Button
              onClick={handleToggleAnswer}
              variant={showAnswer ? "default" : "outline"}
              className="w-full max-w-md"
            >
              {showAnswer ? (
                <>
                  <EyeOff className="h-4 w-4 mr-2" />
                  Hide Answer
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4 mr-2" />
                  Show Answer
                </>
              )}
            </Button>

            <div className="flex justify-between items-center max-w-md mx-auto">
              <Button
                variant="outline"
                onClick={handlePreviousCard}
                disabled={currentCardIndex === 0}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleShuffle}>
                  <Shuffle className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={resetStudySession}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>

              <Button
                onClick={handleNextCard}
                disabled={currentCardIndex === generatedFlashcards.cards.length - 1}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>

          {/* Study Progress */}
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{studiedCards.size}</div>
              <div className="text-sm text-gray-600">Cards Studied</div>
            </div>
            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{getProgressPercentage()}%</div>
              <div className="text-sm text-gray-600">Progress</div>
            </div>
          </div>

          {/* Categories */}
          {generatedFlashcards.categories.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Categories</h4>
              <div className="flex flex-wrap gap-2">
                {generatedFlashcards.categories.map((category, index) => (
                  <Badge key={index} variant="outline">{category}</Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-blue-500" />
          <CardTitle>Flashcard Generator</CardTitle>
          <Badge variant="outline">Phase 2</Badge>
        </div>
        <CardDescription>
          Generate interactive flashcards from "{documentName}" for effective study and memorization.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Flashcard Configuration */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cardCount">Number of Flashcards</Label>
            <Select value={cardCount.toString()} onValueChange={(value) => setCardCount(parseInt(value))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 50 }, (_, i) => i + 1).map(num => (
                  <SelectItem key={num} value={num.toString()}>{num} cards</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="focusAreas">Focus Areas (Optional)</Label>
            <Input
              id="focusAreas"
              placeholder="e.g., key terms, definitions, formulas (comma-separated)"
              value={focusAreas}
              onChange={(e) => setFocusAreas(e.target.value)}
            />
          </div>
        </div>

        {/* Generate Button */}
        <Button 
          onClick={handleGenerateFlashcards}
          disabled={generateMutation.isPending}
          className="w-full"
        >
          {generateMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generating Flashcards...
            </>
          ) : (
            <>
              <BookOpen className="h-4 w-4 mr-2" />
              Generate Flashcards
            </>
          )}
        </Button>

        {/* Info */}
        <Alert>
          <CreditCard className="h-4 w-4" />
          <AlertDescription>
            AI will create {cardCount} flashcards with questions on the front and answers on the back.
            Click cards to flip them, and track your study progress. All flashcards are saved to your library.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}