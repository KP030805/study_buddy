# StudyBuddy AI

An AI-powered study assistant that helps students upload notes, generate summaries, create quizzes, build flashcards, chat with documents, and plan study schedules.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, Tailwind CSS, Framer Motion, Recharts |
| **Backend** | Python 3.10+, Flask, SQLAlchemy, Flask-Migrate |
| **Database** | PostgreSQL |
| **AI** | OpenCode Zen (DeepSeek V4 Flash Free), Sentence Transformers, ChromaDB (RAG) |
| **Session** | Flask-Session (filesystem) |

## Features

- **Upload Notes** — Upload PDF, DOCX, or TXT files
- **AI Summaries** — Generate executive summaries, key concepts, and revision notes
- **Quiz Generator** — Auto-generate quizzes from your documents with difficulty levels
- **Flashcards** — Create and review flashcard sets
- **AI Chat** — Chat with your documents using RAG (Retrieval-Augmented Generation)
- **Study Planner** — Plan study schedules with exam dates and daily hours
- **History** — Track all your study activity

## Prerequisites

- **Python 3.10+** — [Download](https://www.python.org/downloads/)
- **Node.js 18+** — [Download](https://nodejs.org/)
- **PostgreSQL 15+** — [Download](https://www.postgresql.org/download/)
- **Git** — [Download](https://git-scm.com/)

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd StudyBuddyAI
```

### 2. Database Setup

Make sure PostgreSQL is running, then create the database:

```bash
# Windows (using psql)
"C:\Program Files\PostgreSQL\17\bin\psql" -U postgres -c "CREATE DATABASE studybuddy;"
```

### 3. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
# Edit .env file with your settings:
#   DATABASE_URI=postgresql://postgres:YOUR_PASSWORD@localhost:5432/studybuddy
#   SECRET_KEY=your-secret-key
#   ZEN_API_KEY=your-opencode-zen-api-key (from https://opencode.ai/auth)

# Run database migrations
flask db upgrade

# Start the backend server
python run.py
```

The backend runs at **http://127.0.0.1:5000**.

### 4. Frontend Setup

Open a new terminal:

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The frontend runs at **http://localhost:5173**.

## Accessing the App

| Page | URL |
|------|-----|
| Landing Page | http://localhost:5173 |
| Registration | http://localhost:5173/register |
| Login | http://localhost:5173/login |
| Dashboard | http://localhost:5173/dashboard |
| Backend Health | http://127.0.0.1:5000/health |

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `SECRET_KEY` | Flask secret key for sessions | `dev_secret_key_123` |
| `DATABASE_URI` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/studybuddy` |
| `ZEN_API_KEY` | OpenCode Zen API key (DeepSeek V4 Flash Free) | — |

## Project Structure

```
StudyBuddyAI/
├── backend/
│   ├── app/
│   │   ├── models/          # Database models (User, Document, Quiz, etc.)
│   │   ├── routes/          # API route handlers (auth, documents, quizzes, etc.)
│   │   ├── services/        # Business logic (AI service, document processing, RAG)
│   │   ├── utils/           # Utilities (auth middleware)
│   │   └── __init__.py      # Flask app factory
│   ├── migrations/          # Database migration files
│   ├── flask_session/       # Session files (auto-created)
│   ├── .env                 # Environment variables
│   ├── config.py            # App configuration
│   ├── requirements.txt     # Python dependencies
│   └── run.py               # Entry point
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # React context providers (AuthContext)
│   │   ├── pages/           # Page components (Login, Register, Dashboard, etc.)
│   │   └── utils/           # Utilities (axios instance)
│   ├── index.html
│   ├── package.json
│   └── vite.config.js       # Vite config with API proxy
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/documents/upload` | Upload a document |
| GET | `/api/documents` | List user's documents |
| POST | `/api/summaries/generate` | Generate AI summary |
| POST | `/api/quizzes/generate` | Generate quiz |
| POST | `/api/flashcards/generate` | Generate flashcards |
| POST | `/api/chat/send` | Chat with a document |
| POST | `/api/planner/create` | Create study plan |
| GET | `/api/history` | Get study history |