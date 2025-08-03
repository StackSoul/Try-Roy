import { GoogleGenAI } from "@google/genai";

// Initialize Gemini AI client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface GeminiChatOptions {
  message: string;
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
  documentContext?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface GeminiResponse {
  response: string;
  tokensUsed: number;
  model: string;
  provider: 'gemini';
}

export class GeminiService {

  async chatWithDocument(options: GeminiChatOptions): Promise<GeminiResponse> {
    try {
      const { message, conversationHistory = [], documentContext, temperature = 0.3 } = options;

      // Build conversation context
      let prompt = "";
      
      // Add document context if provided
      if (documentContext) {
        prompt += `Document Context:\n${documentContext.substring(0, 12000)}\n\n`;
      }

      // Add conversation history (last 4 exchanges for performance)
      if (conversationHistory.length > 0) {
        const recentHistory = conversationHistory.slice(-8); // Last 4 exchanges (user + assistant)
        prompt += "Previous conversation:\n";
        recentHistory.forEach(msg => {
          prompt += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n`;
        });
        prompt += "\n";
      }

      // Add current user message
      prompt += `Current question: ${message}\n\n`;
      prompt += "Please provide a helpful, educational response based on the document context and conversation history.";

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature,
          maxOutputTokens: options.maxTokens || 800,
        },
      });

      const text = result.text || "I apologize, but I couldn't generate a response. Please try again.";

      // Calculate approximate token usage (Gemini uses different counting, but we'll estimate)
      const estimatedTokens = Math.ceil((prompt.length + text.length) / 4);

      return {
        response: text,
        tokensUsed: estimatedTokens,
        model: "gemini-2.5-flash",
        provider: 'gemini'
      };

    } catch (error: any) {
      console.error('Gemini chat error:', error);
      throw new Error(`Gemini API error: ${error.message || 'Unknown error'}`);
    }
  }

  async generateQuiz(documentContext: string, options: {
    questionCount?: number;
    difficulty?: 'easy' | 'medium' | 'hard';
    focusTopic?: string;
  } = {}): Promise<{ quiz: any; tokensUsed: number }> {
    try {
      const { questionCount = 5, difficulty = 'medium', focusTopic } = options;

      let prompt = `Based on the following document, generate a ${difficulty} level quiz with ${questionCount} multiple-choice questions.

Document Content:
${documentContext.substring(0, 15000)}

Requirements:
- Create exactly ${questionCount} questions
- Each question should have 4 options (A, B, C, D)
- Include the correct answer index (0-3)
- Provide explanations for correct answers
- Focus on key concepts and important information`;

      if (focusTopic) {
        prompt += `\n- Focus specifically on: ${focusTopic}`;
      }

      prompt += `\n\nReturn the response in this exact JSON format:
{
  "quiz": {
    "title": "Quiz Title Here",
    "difficulty": "${difficulty}",
    "questions": [
      {
        "question": "Question text here?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correctAnswer": 0,
        "explanation": "Explanation for the correct answer"
      }
    ],
    "totalQuestions": ${questionCount}
  }
}`;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0.3,
          maxOutputTokens: 1500,
          responseMimeType: "application/json",
        },
      });

      const response = result.text;
      if (!response) {
        throw new Error('No response from Gemini API');
      }
      const estimatedTokens = Math.ceil((prompt.length + response.length) / 4);

      try {
        const quizData = JSON.parse(response);
        return {
          quiz: quizData,
          tokensUsed: estimatedTokens
        };
      } catch (parseError) {
        console.error('Failed to parse Gemini quiz response:', parseError);
        throw new Error('Failed to generate properly formatted quiz');
      }

    } catch (error: any) {
      console.error('Gemini quiz generation error:', error);
      throw new Error(`Gemini quiz generation failed: ${error.message || 'Unknown error'}`);
    }
  }

  async generateFlashcards(documentContext: string, options: {
    cardCount?: number;
    focusArea?: string;
  } = {}): Promise<{ flashcards: any; tokensUsed: number }> {
    try {
      const { cardCount = 10, focusArea } = options;

      let prompt = `Based on the following document, create ${cardCount} educational flashcards covering the most important concepts.

Document Content:
${documentContext.substring(0, 15000)}

Requirements:
- Create exactly ${cardCount} flashcards
- Each flashcard should have a clear question/term on the front
- Provide comprehensive answers/definitions on the back
- Focus on key concepts, definitions, and important facts`;

      if (focusArea) {
        prompt += `\n- Focus specifically on: ${focusArea}`;
      }

      prompt += `\n\nReturn the response in this exact JSON format:
{
  "flashcards": {
    "title": "Flashcard Set Title",
    "cards": [
      {
        "front": "Question or term here",
        "back": "Answer or definition here",
        "category": "Category name"
      }
    ],
    "totalCards": ${cardCount}
  }
}`;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0.3,
          maxOutputTokens: 1200,
          responseMimeType: "application/json",
        },
      });

      const response = result.text;
      if (!response) {
        throw new Error('No response from Gemini API');
      }
      const estimatedTokens = Math.ceil((prompt.length + response.length) / 4);

      try {
        const flashcardData = JSON.parse(response);
        return {
          flashcards: flashcardData,
          tokensUsed: estimatedTokens
        };
      } catch (parseError) {
        console.error('Failed to parse Gemini flashcard response:', parseError);
        throw new Error('Failed to generate properly formatted flashcards');
      }

    } catch (error: any) {
      console.error('Gemini flashcard generation error:', error);
      throw new Error(`Gemini flashcard generation failed: ${error.message || 'Unknown error'}`);
    }
  }

  // Health check method
  async healthCheck(): Promise<boolean> {
    try {
      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: "Hello, this is a health check. Please respond with 'OK'.",
        config: {
          maxOutputTokens: 10,
        },
      });
      
      return result.text?.includes('OK') || false;
    } catch (error) {
      console.error('Gemini health check failed:', error);
      return false;
    }
  }
}

export const geminiService = new GeminiService();