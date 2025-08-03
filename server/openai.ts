import OpenAI from "openai";
import fs from "fs";
import { aiCache } from './ai-cache';
import { usageTracker } from './usage-tracker.js';

// Validate OpenAI API key
const apiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
if (!apiKey || apiKey === "your-api-key") {
  console.error("OpenAI API key not configured properly");
}

const openai = new OpenAI({ 
  apiKey: apiKey || "your-api-key",
  timeout: 120000 // 2 minute timeout
});

export interface TranscriptionResult {
  text: string;
  duration: number;
}

export interface SummaryResult {
  summary: string;
  keyPoints: string[];
  wordCount: number;
}

export interface ChatResponse {
  response: string;
  conversationId: string;
}

// Phase 2: Document processing interfaces
export interface DocumentContext {
  filename: string;
  contentType?: string;
  wordCount?: number;
  extractedText: string;
  s3Url?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface QuizData {
  title: string;
  description: string;
  questions: QuizQuestion[];
  metadata: {
    totalQuestions: number;
    difficulty: string;
    estimatedTime: number;
    topics: string[];
  };
}

export interface FlashcardData {
  cards: Array<{
    front: string;
    back: string;
    category?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
  }>;
  metadata: {
    totalCards: number;
    categories: string[];
    sourceDocument: string;
  };
}

export async function transcribeAudio(audioFilePath: string, originalFilename: string): Promise<TranscriptionResult> {
  const startTime = Date.now();
  console.log(`Starting transcription for ${originalFilename}...`);
  
  try {
    // Get file extension from original filename
    const extension = originalFilename.split('.').pop()?.toLowerCase();
    
    // Create a temporary file with the correct extension
    const tempFileName = `${audioFilePath}.${extension}`;
    fs.copyFileSync(audioFilePath, tempFileName);
    
    console.log(`File prepared, sending to OpenAI API...`);
    
    const audioReadStream = fs.createReadStream(tempFileName);

    const transcription = await openai.audio.transcriptions.create({
      file: audioReadStream,
      model: "whisper-1",
      response_format: "json", // Use simple JSON instead of verbose for speed
      language: "en", // Specify language to speed up processing
    });

    // Close the stream
    audioReadStream.destroy();
    
    // Clean up temporary file safely
    try {
      if (fs.existsSync(tempFileName)) {
        fs.unlinkSync(tempFileName);
      }
    } catch (cleanupError) {
      console.warn("Warning: Could not clean up temporary file:", tempFileName);
    }

    const processingTime = Date.now() - startTime;
    console.log(`Transcription completed in ${processingTime}ms`);

    return {
      text: transcription.text,
      duration: 0, // Simple JSON format doesn't include duration
    };
  } catch (error) {
    console.error("Transcription error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Transcription failed: ${errorMessage}`);
  }
}

export async function summarizeTranscription(transcriptionText: string, customPrompt?: string, userId?: number): Promise<SummaryResult> {
  try {
    console.log("Starting transcription summarization...");
    
    // Check if API key is configured
    if (!apiKey || apiKey === "your-api-key") {
      throw new Error("OpenAI API key is not properly configured");
    }
    
    // Validate input
    if (!transcriptionText || transcriptionText.trim().length === 0) {
      throw new Error("No transcription text provided for summarization");
    }
    
    // Truncate very long transcriptions to avoid API limits
    const maxLength = 15000; // Reasonable limit for OpenAI API
    let processedText = transcriptionText;
    if (transcriptionText.length > maxLength) {
      processedText = transcriptionText.substring(0, maxLength) + "... [Text truncated for processing]";
      console.log(`Truncated transcription from ${transcriptionText.length} to ${processedText.length} characters`);
    }
    
    const defaultPrompt = "Please summarize the following transcription and extract the main key points:";
    const userPrompt = customPrompt || defaultPrompt;
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Using gpt-4o-mini for better cost efficiency
      messages: [
        {
          role: "system",
          content: "You are an expert at summarizing transcriptions. Provide professional, structured analysis using clear business language. FORMATTING REQUIREMENTS: 1. NEVER use asterisks (*) anywhere 2. NEVER use emojis 3. Use bullet points (•) for lists 4. Use numbered points (1., 2., 3.) for sequences 5. Use professional vocabulary and proper grammar. Create a comprehensive summary and extract actionable key points. Respond with JSON in this format: { 'summary': string, 'keyPoints': string[], 'wordCount': number }"
        },
        {
          role: "user",
          content: `${userPrompt}\n\nTranscription:\n${processedText}`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 800,
      temperature: 0.3,
    });

    // Check if response is valid
    if (!response?.choices?.[0]?.message?.content) {
      throw new Error("OpenAI API returned empty response");
    }

    const content = response.choices[0].message.content.trim();
    if (!content) {
      throw new Error("OpenAI API returned empty content");
    }

    let result;
    try {
      result = JSON.parse(content);
    } catch (parseError) {
      console.error("Failed to parse OpenAI response:", content);
      const parseErrorMessage = parseError instanceof Error ? parseError.message : String(parseError);
      throw new Error(`Failed to parse OpenAI response: ${parseErrorMessage}`);
    }
    
    // Post-process summary content to ensure proper formatting
    let processedSummary = result.summary || '';
    let processedKeyPoints = result.keyPoints || [];
    
    // Clean summary text
    processedSummary = processedSummary.replace(/\*([^*]+)\*/g, '$1'); // Remove asterisks around text
    processedSummary = processedSummary.replace(/\*/g, ''); // Remove isolated asterisks
    processedSummary = processedSummary.replace(/  +/g, ' ').trim(); // Clean up spacing
    
    // Clean key points
    processedKeyPoints = processedKeyPoints.map((point: string) => {
      let cleanPoint = point.replace(/\*([^*]+)\*/g, '$1'); // Remove asterisks around text
      cleanPoint = cleanPoint.replace(/^\* /gm, ''); // Remove leading asterisks
      cleanPoint = cleanPoint.replace(/\*/g, ''); // Remove isolated asterisks
      return cleanPoint.replace(/  +/g, ' ').trim(); // Clean up spacing
    });
    
    console.log("Transcription summarization completed");
    
    // Track AI token usage if userId is provided
    if (userId && response.usage) {
      await usageTracker.trackTokenUsage(userId, {
        inputTokens: response.usage.prompt_tokens || 0,
        outputTokens: response.usage.completion_tokens || 0,
        totalTokens: response.usage.total_tokens || 0,
        estimatedCost: 0,
        operationType: 'notes_generation',
        modelUsed: 'gpt-4o-mini',
        metadata: {
          textLength: processedText.length,
          summaryLength: processedSummary.length,
          processingTime: Date.now() - Date.now()
        }
      });
    }
    
    return {
      summary: processedSummary,
      keyPoints: processedKeyPoints,
      wordCount: result.wordCount || transcriptionText.split(' ').length,
    };
  } catch (error) {
    console.error("OpenAI summarization error:", error);
    
    // Type guard for error objects
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorCode = (error as any)?.code;
    
    // Provide more specific error messages for common production issues
    if (errorMessage?.includes('rate limit')) {
      throw new Error(`OpenAI rate limit exceeded. Please try again in a few minutes.`);
    } else if (errorMessage?.includes('quota')) {
      throw new Error(`OpenAI API quota exceeded. Please check your account.`);
    } else if (errorMessage?.includes('timeout')) {
      throw new Error(`OpenAI API request timed out. Please try again.`);
    } else if (errorMessage?.includes('network')) {
      throw new Error(`Network error connecting to OpenAI. Please try again.`);
    } else if (errorCode === 'insufficient_quota') {
      throw new Error(`OpenAI API quota insufficient. Please check your account billing.`);
    } else if (errorCode === 'rate_limit_exceeded') {
      throw new Error(`OpenAI rate limit exceeded. Please wait and try again.`);
    } else {
      throw new Error(`Summarization failed: ${errorMessage || 'Unknown error occurred'}`);
    }
  }
}

export async function chatWithTranscription(
  transcriptionText: string,
  userMessage: string,
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [],
  userId?: number
): Promise<ChatResponse> {
  try {
    console.log("Starting chat with transcription...");
    
    const messages = [
      {
        role: "system" as const,
        content: `You are a professional AI assistant helping users understand and analyze the following transcription. Provide clear, business-appropriate responses using proper formatting and professional language.

CRITICAL FORMATTING REQUIREMENTS - ABSOLUTELY MANDATORY:
1. NEVER use asterisks (*) in any context - this is completely forbidden
2. NEVER use emojis, casual symbols, or informal formatting
3. For step-by-step processes, procedures, or ranked items: Use numbered lists (1., 2., 3.)
4. For general lists, features, benefits, or non-sequential items: Use bullet points (•)
5. For sub-points under main items: Use hyphens (-)
6. Double-check your entire response before sending to ensure zero asterisks

LOGICAL FORMATTING EXAMPLES:
For sequences/processes: "Here are the steps: 1. First step 2. Second step 3. Third step"
For feature lists: "Key benefits include: • First benefit • Second benefit • Third benefit"
For sub-categories: "Main point: - Sub-point one - Sub-point two"

Transcription content:
${transcriptionText}

Professional Communication Standards:
• Analyze the transcription content thoroughly and provide actionable insights
• Quote specific sections from the transcription when relevant
• Use professional business language appropriate for academic and corporate settings
• Structure information logically with clear hierarchies
• Provide concrete examples and specific recommendations when possible
• Maintain objective, analytical tone without casual expressions
• Ensure all formatting choices serve clarity and professionalism`
      },
      ...conversationHistory,
      {
        role: "user" as const,
        content: userMessage
      }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: messages,
      max_tokens: 800,
      temperature: 0.7,
    });

    const conversationId = Date.now().toString(); // Simple conversation ID
    
    // Check if response is valid
    if (!response?.choices?.[0]?.message?.content) {
      throw new Error("OpenAI API returned empty chat response");
    }

    // Post-process response to ensure no asterisks and proper formatting
    let responseContent = response.choices[0].message.content;
    
    // Comprehensive asterisk elimination - all patterns
    responseContent = responseContent.replace(/\*([^*]+)\*/g, '$1'); // Remove asterisks around text
    responseContent = responseContent.replace(/^\* /gm, '• '); // Replace list asterisks with bullets
    responseContent = responseContent.replace(/\* /g, '• '); // Replace any remaining asterisks
    responseContent = responseContent.replace(/\*/g, ''); // Remove any isolated asterisks
    
    // Ensure proper spacing around formatting
    responseContent = responseContent.replace(/•([^\s])/g, '• $1'); // Add space after bullets
    responseContent = responseContent.replace(/(\d+\.)([^\s])/g, '$1 $2'); // Add space after numbers
    
    // Clean up multiple spaces and improve formatting
    responseContent = responseContent.replace(/  +/g, ' '); // Remove multiple spaces
    responseContent = responseContent.trim();
    
    console.log("Chat with transcription completed");
    
    // Track AI token usage if userId is provided
    if (userId && response.usage) {
      await usageTracker.trackTokenUsage(userId, {
        inputTokens: response.usage.prompt_tokens || 0,
        outputTokens: response.usage.completion_tokens || 0,
        totalTokens: response.usage.total_tokens || 0,
        estimatedCost: 0,
        operationType: 'ai_chat',
        modelUsed: 'gpt-4o',
        metadata: {
          transcriptionLength: transcriptionText.length,
          responseLength: responseContent.length,
          conversationTurns: conversationHistory.length
        }
      });
    }
    
    return {
      response: responseContent,
      conversationId: conversationId,
    };
  } catch (error) {
    console.error("OpenAI chat error:", error);
    
    // Type guard for error objects
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorCode = (error as any)?.code;
    
    // Provide more specific error messages for common production issues
    if (errorMessage?.includes('rate limit')) {
      throw new Error(`OpenAI rate limit exceeded. Please try again in a few minutes.`);
    } else if (errorMessage?.includes('quota')) {
      throw new Error(`OpenAI API quota exceeded. Please check your account.`);
    } else if (errorMessage?.includes('timeout')) {
      throw new Error(`OpenAI API request timed out. Please try again.`);
    } else if (errorMessage?.includes('network')) {
      throw new Error(`Network error connecting to OpenAI. Please try again.`);
    } else if (errorCode === 'insufficient_quota') {
      throw new Error(`OpenAI API quota insufficient. Please check your account billing.`);
    } else if (errorCode === 'rate_limit_exceeded') {
      throw new Error(`OpenAI rate limit exceeded. Please wait and try again.`);
    } else {
      throw new Error(`Chat failed: ${errorMessage || 'Unknown error occurred'}`);
    }
  }
}

// Phase 2: Enhanced chat with document integration
export async function chatWithDocument(
  message: string, 
  documentContext: DocumentContext, 
  conversationHistory: Array<{role: string, content: string}> = [],
  userId?: number
): Promise<string> {
  try {
    console.log(`[Phase 2 OpenAI] ⚡ Starting optimized document chat for: ${documentContext.filename}`);
    
    if (!apiKey || apiKey === "your-api-key") {
      throw new Error('OpenAI API key not configured properly. Please provide a valid API key.');
    }

    // Generate content hash for caching
    const contentHash = aiCache.generateContentHash(documentContext.extractedText);
    const documentId = documentContext.filename;

    // Check cache first for instant responses
    const cachedResponse = aiCache.getCachedResponse(message, documentId, contentHash);
    if (cachedResponse) {
      console.log(`[Phase 2 OpenAI] ⚡ Cache hit! Instant response for: ${message.substring(0, 50)}...`);
      return cachedResponse || '';
    }

    // Use cached document summary if available for large documents
    let documentContent = documentContext.extractedText;
    const cachedSummary = aiCache.getCachedDocumentSummary(documentId);
    if (cachedSummary && documentContent.length > 8000) {
      if (cachedSummary) {
        console.log(`[Phase 2 OpenAI] Using cached summary (${cachedSummary.length} chars vs ${documentContent.length} chars)`);
        documentContent = cachedSummary;
      }
    }

    // Build optimized system prompt with reduced content
    const systemPrompt = `You are an AI learning assistant specializing in document analysis and educational content generation. 

DOCUMENT CONTEXT:
- Filename: ${documentContext.filename}
- Content Type: ${documentContext.contentType || 'Unknown'}
- Word Count: ${documentContext.wordCount || 'Unknown'}
- Document Content: ${documentContent.substring(0, 12000)}${documentContent.length > 12000 ? '...[truncated for speed]' : ''}

CAPABILITIES:
- Answer questions about the document content
- Generate quizzes, flashcards, and study notes
- Explain concepts from the document
- Provide summaries and key insights
- Suggest learning strategies

INSTRUCTIONS:
- Always base your responses on the actual document content
- If asked to generate educational content, create high-quality, accurate materials
- Be helpful, educational, and engaging
- If the user asks for quiz or flashcard generation, guide them to use the specific generation endpoints`;

    // Build conversation messages with optimized history (keep only recent exchanges)
    const recentHistory = conversationHistory.slice(-4); // Keep only last 4 exchanges for speed
    const messages = [
      { role: 'system', content: systemPrompt },
      ...recentHistory,
      { role: 'user', content: message }
    ];

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: messages as any,
      max_tokens: 800, // Reduced for faster responses
      temperature: 0.3 // Lower for faster, more deterministic responses
    });

    const response = completion.choices[0]?.message?.content;
    
    if (!response) {
      throw new Error('OpenAI returned empty response');
    }

    // Cache the response for future use
    aiCache.cacheResponse(message, documentId, contentHash, response);

    console.log(`[Phase 2 OpenAI] ⚡ Document chat completed and cached (${response.length} chars)`);
    
    // Track AI token usage if userId is provided
    if (userId && completion.usage) {
      await usageTracker.trackTokenUsage(userId, {
        inputTokens: completion.usage.prompt_tokens || 0,
        outputTokens: completion.usage.completion_tokens || 0,
        totalTokens: completion.usage.total_tokens || 0,
        estimatedCost: 0,
        operationType: 'ai_chat',
        modelUsed: 'gpt-4o-mini',
        metadata: {
          documentFilename: documentContext.filename,
          documentLength: documentContext.extractedText?.length || 0,
          responseLength: response.length,
          processingTime: Date.now() - performance.now()
        }
      });
    }
    
    return response;

  } catch (error) {
    console.error('[Phase 2 OpenAI] Document chat error:', error);
    
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    // Enhanced error handling for common production issues
    if (errorMessage?.includes('rate limit')) {
      throw new Error('OpenAI rate limit exceeded. Please try again in a few minutes.');
    } else if (errorMessage?.includes('quota')) {
      throw new Error('OpenAI API quota exceeded. Please check your account.');
    } else if (errorMessage?.includes('timeout')) {
      throw new Error('OpenAI API request timed out. Please try again.');
    } else if (errorMessage?.includes('network')) {
      throw new Error('Network error connecting to OpenAI. Please try again.');
    } else {
      throw new Error(`Document chat failed: ${errorMessage || 'Unknown error'}`);
    }
  }
}

// Phase 2: Generate quiz from document
export async function generateQuizFromDocument(
  documentText: string,
  options: {
    filename: string;
    difficulty: 'easy' | 'medium' | 'hard';
    questionCount: number;
    topics: string[];
  },
  userId?: number
): Promise<QuizData> {
  try {
    console.log(`[Phase 2 OpenAI] Generating quiz from document: ${options.filename}`);
    
    if (!apiKey || apiKey === "your-api-key") {
      throw new Error('OpenAI API key not configured properly. Please provide a valid API key.');
    }

    const prompt = `Generate a ${options.difficulty} difficulty quiz with ${options.questionCount} questions based on the following document content.

DOCUMENT: ${options.filename}
CONTENT: ${documentText.substring(0, 8000)} ${documentText.length > 8000 ? '...(truncated)' : ''}

REQUIREMENTS:
- Create exactly ${options.questionCount} multiple choice questions
- Difficulty level: ${options.difficulty}
- Questions should cover key concepts and important information
- Each question should have 4 options with only one correct answer
- Provide explanations for correct answers
- Include a variety of question types (factual, conceptual, analytical)
${options.topics.length > 0 ? `- Focus on these topics: ${options.topics.join(', ')}` : ''}

FORMAT YOUR RESPONSE AS VALID JSON:
{
  "title": "Quiz Title",
  "description": "Brief description",
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Why this answer is correct",
      "difficulty": "${options.difficulty}"
    }
  ],
  "metadata": {
    "totalQuestions": ${options.questionCount},
    "difficulty": "${options.difficulty}",
    "estimatedTime": 15,
    "topics": ["topic1", "topic2"]
  }
}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are an expert educational content creator. Generate high-quality quiz questions based on document content. Always respond with valid JSON.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 2000,
      temperature: 0.3 // Lower temperature for more consistent formatting
    });

    const response = completion.choices[0]?.message?.content;
    
    if (!response) {
      throw new Error('OpenAI returned empty response');
    }

    // Parse JSON response
    let quizData: QuizData;
    try {
      quizData = JSON.parse(response);
    } catch (parseError) {
      console.error('[Phase 2 OpenAI] JSON parse error:', parseError);
      throw new Error('Failed to parse quiz data from OpenAI response');
    }

    console.log(`[Phase 2 OpenAI] Quiz generated with ${quizData.questions.length} questions`);
    
    // Track AI token usage if userId is provided
    if (userId && completion.usage) {
      await usageTracker.trackTokenUsage(userId, {
        inputTokens: completion.usage.prompt_tokens || 0,
        outputTokens: completion.usage.completion_tokens || 0,
        totalTokens: completion.usage.total_tokens || 0,
        estimatedCost: 0,
        operationType: 'quiz_generation',
        modelUsed: 'gpt-4o-mini',
        metadata: {
          documentFilename: options.filename,
          documentLength: documentText.length,
          difficulty: options.difficulty,
          questionCount: options.questionCount,
          generatedQuestions: quizData.questions.length
        }
      });
    }
    
    return quizData;

  } catch (error) {
    console.error('[Phase 2 OpenAI] Quiz generation error:', error);
    throw new Error(`Failed to generate quiz: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Phase 2: Generate flashcards from document
export async function generateFlashcardsFromDocument(
  documentText: string,
  options: {
    filename: string;
    cardCount: number;
    focusAreas: string[];
  },
  userId?: number
): Promise<FlashcardData> {
  try {
    console.log(`[Phase 2 OpenAI] Generating flashcards from document: ${options.filename}`);
    
    if (!apiKey || apiKey === "your-api-key") {
      throw new Error('OpenAI API key not configured properly. Please provide a valid API key.');
    }

    const prompt = `Generate ${options.cardCount} flashcards based on the following document content.

DOCUMENT: ${options.filename}
CONTENT: ${documentText.substring(0, 8000)} ${documentText.length > 8000 ? '...(truncated)' : ''}

REQUIREMENTS:
- Create exactly ${options.cardCount} flashcards
- Front: Question, term, or concept
- Back: Answer, definition, or explanation
- Focus on key concepts, important facts, and learning objectives
- Include a mix of factual recall and conceptual understanding
- Categorize cards by topic when possible
${options.focusAreas.length > 0 ? `- Prioritize these focus areas: ${options.focusAreas.join(', ')}` : ''}

FORMAT YOUR RESPONSE AS VALID JSON:
{
  "cards": [
    {
      "front": "Question or term",
      "back": "Answer or definition",
      "category": "Topic category",
      "difficulty": "easy|medium|hard"
    }
  ],
  "metadata": {
    "totalCards": ${options.cardCount},
    "categories": ["category1", "category2"],
    "sourceDocument": "${options.filename}"
  }
}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are an expert educational content creator. Generate high-quality flashcards based on document content. Always respond with valid JSON.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 2000,
      temperature: 0.3
    });

    const response = completion.choices[0]?.message?.content;
    
    if (!response) {
      throw new Error('OpenAI returned empty response');
    }

    // Parse JSON response
    let flashcardsData: FlashcardData;
    try {
      flashcardsData = JSON.parse(response);
    } catch (parseError) {
      console.error('[Phase 2 OpenAI] JSON parse error:', parseError);
      throw new Error('Failed to parse flashcards data from OpenAI response');
    }

    console.log(`[Phase 2 OpenAI] Flashcards generated: ${flashcardsData.cards.length} cards`);
    
    // Track AI token usage if userId is provided
    if (userId && completion.usage) {
      await usageTracker.trackTokenUsage(userId, {
        inputTokens: completion.usage.prompt_tokens || 0,
        outputTokens: completion.usage.completion_tokens || 0,
        totalTokens: completion.usage.total_tokens || 0,
        estimatedCost: 0,
        operationType: 'flashcard_generation',
        modelUsed: 'gpt-4o-mini',
        metadata: {
          documentFilename: options.filename,
          documentLength: documentText.length,
          cardCount: options.cardCount,
          generatedCards: flashcardsData.cards.length,
          focusAreas: options.focusAreas
        }
      });
    }
    
    return flashcardsData;

  } catch (error) {
    console.error('[Phase 2 OpenAI] Flashcards generation error:', error);
    throw new Error(`Failed to generate flashcards: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
