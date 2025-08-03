# Try Roy - AI-Powered Learning Platform

An advanced AI-powered learning management platform with comprehensive transcription services, document processing, and educational content generation.

## Features

- **AI Transcription**: Multi-provider transcription with Deepgram, OpenAI Whisper, and AssemblyAI
- **Document Processing**: AWS S3 + Lambda integration for PDF, DOCX, and image processing
- **Educational Tools**: AI-powered quiz generation, flashcards, and study notes
- **Learning Platform**: Interactive document library with AI chat assistant
- **User Management**: Subscription tiers with usage tracking and proration
- **Admin Dashboard**: Comprehensive analytics and system management

## Technology Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **AI Services**: Gemini 2.5 Flash, OpenAI GPT-4, Deepgram Nova-2
- **Cloud**: AWS S3 + CloudFront + Lambda + ECS Fargate
- **Caching**: Redis for distributed sessions and rate limiting

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables (see `.env.example`)

3. Run development server:
```bash
npm run dev
```

## Production Deployment

Build Docker image:
```bash
docker build -t tryroy-app:latest .
```

Deploy to AWS ECS Fargate (see deployment documentation).

## License

All rights reserved.