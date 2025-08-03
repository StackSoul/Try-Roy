// Multi-Provider AI Manager for Global Scalability
import OpenAI from 'openai';
import { geminiService, GeminiService } from './gemini-service';

interface AIProvider {
  id: string;
  name: string;
  available: boolean;
  healthScore: number;
  lastError?: string;
  responseTime: number;
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatCompletionOptions {
  max_tokens?: number;
  temperature?: number;
  model?: string;
}

interface ChatCompletionResponse {
  choices: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

class AIProviderManager {
  private providers: Map<string, AIProvider> = new Map();
  private openai: OpenAI;
  private gemini: GeminiService;
  
  constructor() {
    // Initialize OpenAI as fallback provider
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    // Initialize Gemini as primary provider
    this.gemini = geminiService;

    // Initialize providers
    this.initializeProviders();
  }

  private initializeProviders() {
    this.providers.set('openai', {
      id: 'openai',
      name: 'OpenAI GPT',
      available: !!process.env.OPENAI_API_KEY,
      healthScore: 100,
      responseTime: 0
    });

    // Placeholder for future providers
    this.providers.set('anthropic', {
      id: 'anthropic',
      name: 'Claude',
      available: false, // Will be enabled when API key is provided
      healthScore: 100,
      responseTime: 0
    });

    this.providers.set('gemini', {
      id: 'gemini',
      name: 'Gemini 2.5 Flash',
      available: !!process.env.GEMINI_API_KEY,
      healthScore: 100,
      responseTime: 0
    });
  }

  async createChatCompletion(
    messages: ChatMessage[], 
    options: ChatCompletionOptions = {}
  ): Promise<ChatCompletionResponse> {
    const startTime = Date.now();
    
    try {
      // Use OpenAI as primary provider for now
      const response = await this.openai.chat.completions.create({
        model: options.model || 'gpt-4o-mini',
        messages,
        max_tokens: options.max_tokens || 800,
        temperature: options.temperature || 0.3,
      });

      const responseTime = Date.now() - startTime;
      this.updateProviderHealth('openai', true, responseTime);

      return {
        choices: response.choices.map(choice => ({
          message: {
            content: choice.message?.content || ''
          }
        })),
        usage: response.usage ? {
          prompt_tokens: response.usage.prompt_tokens,
          completion_tokens: response.usage.completion_tokens,
          total_tokens: response.usage.total_tokens
        } : undefined
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.updateProviderHealth('openai', false, responseTime, error);
      
      console.error('[AI Provider Manager] OpenAI error:', error);
      throw error;
    }
  }

  private updateProviderHealth(
    providerId: string, 
    success: boolean, 
    responseTime: number, 
    error?: any
  ) {
    const provider = this.providers.get(providerId);
    if (!provider) return;

    provider.responseTime = responseTime;
    
    if (success) {
      provider.healthScore = Math.min(100, provider.healthScore + 5);
      provider.lastError = undefined;
    } else {
      provider.healthScore = Math.max(0, provider.healthScore - 20);
      provider.lastError = error?.message || 'Unknown error';
    }

    provider.available = provider.healthScore > 30;
    this.providers.set(providerId, provider);
  }

  getProviderHealth(): AIProvider[] {
    return Array.from(this.providers.values());
  }

  async healthCheck(): Promise<{ status: string; providers: AIProvider[] }> {
    const providers = this.getProviderHealth();
    const availableProviders = providers.filter(p => p.available);
    
    return {
      status: availableProviders.length > 0 ? 'healthy' : 'degraded',
      providers
    };
  }

  // PHASE 2: AI Chat with Document Context
  async chatWithDocument({
    documentContent,
    userMessage,
    conversationHistory = [],
    documentContext
  }: {
    documentContent: string;
    userMessage: string;
    conversationHistory: Array<{role: string; content: string}>;
    documentContext: {
      filename: string;
      wordCount: number;
      contentType: string;
    };
  }): Promise<{response: string; tokensUsed: number; provider: string}> {
    
    // Try Gemini first (primary provider)
    if (this.providers.get('gemini')?.available) {
      try {
        console.log(`[AI Chat] Using Gemini 2.5 Flash (primary) for document: ${documentContext.filename}`);
        
        const geminiResponse = await this.gemini.chatWithDocument({
          message: userMessage,
          conversationHistory: conversationHistory.map(msg => ({
            role: msg.role as 'user' | 'assistant',
            content: msg.content
          })),
          documentContext: documentContent,
          maxTokens: 800,
          temperature: 0.3
        });

        console.log(`[AI Chat] Gemini response successful (${geminiResponse.tokensUsed} tokens)`);
        return geminiResponse;

      } catch (geminiError) {
        console.error('[AI Chat] Gemini failed, falling back to OpenAI:', geminiError);
        // Continue to OpenAI fallback
      }
    }

    // Fallback to OpenAI
    try {
      console.log(`[AI Chat] Using OpenAI fallback for document: ${documentContext.filename}`);

      // Limit document content for processing
      const maxContentLength = 12000;
      const truncatedContent = documentContent.length > maxContentLength 
        ? documentContent.substring(0, maxContentLength) + '...'
        : documentContent;

      // Build conversation context
      const messages: Array<{role: 'system' | 'user' | 'assistant'; content: string}> = [
        {
          role: 'system',
          content: `You are an AI assistant helping users understand and analyze documents. You have access to the content of "${documentContext.filename}" (${documentContext.wordCount} words). Provide helpful, accurate responses based on the document content. Be concise but informative.`
        },
        {
          role: 'user',
          content: `Document content:\n${truncatedContent}`
        },
        ...conversationHistory.slice(-4).map(msg => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content
        })),
        {
          role: 'user',
          content: userMessage
        }
      ];

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages,
        max_tokens: 800,
        temperature: 0.3
      }, {
        timeout: 20000
      });

      const response = completion.choices[0]?.message?.content || 'Unable to process your request at this time.';
      const tokensUsed = completion.usage?.total_tokens || 0;

      console.log(`[AI Chat] OpenAI fallback successful (${tokensUsed} tokens)`);
      return {
        response,
        tokensUsed,
        provider: 'openai'
      };

    } catch (error) {
      console.error('[AI Chat] Both providers failed:', error);
      throw new Error('AI chat processing failed - all providers unavailable');
    }
  }

  // PHASE 2: Generate Quiz from Document
  async generateQuizFromDocument({
    documentContent,
    questionCount = 5,
    difficulty = 'medium',
    focusAreas = [],
    documentContext
  }: {
    documentContent: string;
    questionCount: number;
    difficulty: string;
    focusAreas: string[];
    documentContext: {
      filename: string;
      contentType: string;
    };
  }): Promise<any> {
    try {
      console.log(`[Phase 2 Quiz Generation] Generating ${questionCount} ${difficulty} questions`);

      // Limit content for processing
      const maxContentLength = 15000;
      const truncatedContent = documentContent.length > maxContentLength 
        ? documentContent.substring(0, maxContentLength) + '...'
        : documentContent;

      const focusInstruction = focusAreas.length > 0 
        ? `Focus particularly on these areas: ${focusAreas.join(', ')}.`
        : '';

      const prompt = `Create a ${difficulty} level quiz with ${questionCount} multiple choice questions based on this document "${documentContext.filename}".

${focusInstruction}

Format your response as JSON:
{
  "title": "Quiz title",
  "questions": [
    {
      "question": "Question text",
      "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
      "correctAnswer": "A",
      "explanation": "Brief explanation"
    }
  ]
}

Document content:
${truncatedContent}`;

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1500,
        temperature: 0.3
      }, {
        timeout: 20000
      });

      const response = completion.choices[0]?.message?.content || '';
      
      try {
        return JSON.parse(response);
      } catch (parseError) {
        console.error('[Phase 2 Quiz Generation] JSON parse error:', parseError);
        return {
          title: `Quiz: ${documentContext.filename}`,
          questions: [{
            question: "What is the main topic of this document?",
            options: ["A) General content", "B) Specific details", "C) Related information", "D) Supporting data"],
            correctAnswer: "A",
            explanation: "Quiz generation temporarily unavailable."
          }]
        };
      }

    } catch (error) {
      console.error('[Phase 2 Quiz Generation] Error:', error);
      throw new Error('Quiz generation failed');
    }
  }

  // PHASE 2: Generate Flashcards from Document
  async generateFlashcardsFromDocument({
    documentContent,
    cardCount = 10,
    focusAreas = [],
    documentContext
  }: {
    documentContent: string;
    cardCount: number;
    focusAreas: string[];
    documentContext: {
      filename: string;
      contentType: string;
    };
  }): Promise<any> {
    try {
      console.log(`[Phase 2 Flashcard Generation] Generating ${cardCount} flashcards`);

      // Limit content for processing
      const maxContentLength = 15000;
      const truncatedContent = documentContent.length > maxContentLength 
        ? documentContent.substring(0, maxContentLength) + '...'
        : documentContent;

      const focusInstruction = focusAreas.length > 0 
        ? `Focus particularly on these areas: ${focusAreas.join(', ')}.`
        : '';

      const prompt = `Create ${cardCount} flashcards based on this document "${documentContext.filename}".

${focusInstruction}

Format your response as JSON:
{
  "title": "Flashcard set title",
  "cards": [
    {
      "front": "Question or prompt",
      "back": "Answer or explanation",
      "category": "Topic category"
    }
  ]
}

Document content:
${truncatedContent}`;

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1200,
        temperature: 0.3
      }, {
        timeout: 20000
      });

      const response = completion.choices[0]?.message?.content || '';
      
      try {
        return JSON.parse(response);
      } catch (parseError) {
        console.error('[Phase 2 Flashcard Generation] JSON parse error:', parseError);
        return {
          title: `Flashcards: ${documentContext.filename}`,
          cards: [{
            front: "What is this document about?",
            back: "Document content processed successfully.",
            category: "General"
          }]
        };
      }

    } catch (error) {
      console.error('[Phase 2 Flashcard Generation] Error:', error);
      throw new Error('Flashcard generation failed');
    }
  }
}

export const aiProviderManager = new AIProviderManager();