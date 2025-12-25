# Production-Grade Chat Application

A scalable real-time chat application built with **Node.js**, **React**, **TypeScript**, **PostgreSQL**, **Prisma**, **RabbitMQ**, **Redis**, and **Socket.IO**.

## Features

- 📱 **Real-time messaging** with Socket.IO
- 📎 **File sharing** - Images, videos, audio, and documents
- 🔐 **Authentication** - Email/password + Google OAuth
- 🎨 **Three stunning themes** - Light, Dark, and Neon Blue
- 📦 **Message queuing** with RabbitMQ
- ⚡ **Caching** with Redis
- 🗄️ **PostgreSQL** database with Prisma ORM

## Tech Stack

### Backend
- Node.js + Express + TypeScript
- PostgreSQL + Prisma ORM
- Redis (caching, sessions, online status)
- RabbitMQ (message queuing)
- Socket.IO (real-time communication)
- Passport.js (authentication)

### Frontend
- React 18 + TypeScript
- Vite (build tool)
- Redux Toolkit (state management)
- Socket.IO Client
- Lucide Icons

## Getting Started

### Prerequisites

- Node.js 18+
- Docker & Docker Compose
- npm or yarn

### 1. Start Infrastructure

```bash
# Start PostgreSQL, Redis, and RabbitMQ
docker-compose up -d
```

### 2. Setup Backend

```bash
cd server

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Generate Prisma client
npm run db:generate

# Push database schema
npm run db:push

# Start development server
npm run dev
```

### 3. Setup Frontend

```bash
cd client

# Install dependencies
npm install

# Start development server
npm run dev
```

### 4. Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001
- **RabbitMQ Management**: http://localhost:15672 (chatuser/chatpassword)

## Project Structure

```
My-Chat-App/
├── server/                 # Backend
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── modules/        # Feature modules
│   │   │   ├── auth/       # Authentication
│   │   │   ├── user/       # User management
│   │   │   ├── conversation/ # Conversations
│   │   │   ├── message/    # Messages
│   │   │   └── upload/     # File uploads
│   │   ├── socket/         # WebSocket handlers
│   │   ├── middleware/     # Express middleware
│   │   ├── utils/          # Utility functions
│   │   └── types/          # TypeScript types
│   └── prisma/             # Database schema
│
├── client/                 # Frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── ui/         # Base UI components
│   │   │   ├── chat/       # Chat-specific components
│   │   │   └── layout/     # Layout components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── services/       # API services
│   │   ├── store/          # Redux store
│   │   ├── styles/         # CSS & themes
│   │   └── types/          # TypeScript types
│
└── docker-compose.yml      # Docker infrastructure
```

## Themes

| Theme | Description |
|-------|-------------|
| **Light** | Clean, minimal, professional |
| **Dark** | GitHub-style dark mode |
| **Neon Blue** | Cyberpunk with glowing effects |

Press the theme toggle button in the chat sidebar to cycle through themes.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Get current user
- `GET /api/auth/google` - Google OAuth

### Users
- `GET /api/users/search` - Search users
- `GET /api/users/:id` - Get user by ID

### Conversations
- `GET /api/conversations` - Get user's conversations
- `POST /api/conversations` - Create conversation
- `GET /api/conversations/:id` - Get conversation
- `POST /api/conversations/:id/read` - Mark as read

### Messages
- `GET /api/conversations/:id/messages` - Get messages
- `POST /api/conversations/:id/messages` - Send message
- `PUT /api/messages/:id` - Edit message
- `DELETE /api/messages/:id` - Delete message

## License

MIT
