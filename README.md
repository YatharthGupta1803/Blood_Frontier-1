# Blood Frontier 🤠

A multiplayer Western FPS game built with modern web technologies. Blood Frontier is an MVP featuring real-time gameplay with an authoritative server architecture.

## Overview

Blood Frontier is a fast-paced Western-themed first-person shooter featuring:

- **Real-time Multiplayer Gameplay** via WebSocket connections
- **3D Graphics** powered by Three.js
- **Secure Authentication** with JWT tokens and bcrypt password hashing
- **Persistent Data** using PostgreSQL
- **Full-Stack TypeScript** for type-safe development

## Tech Stack

### Frontend

- **React 18** - UI framework
- **Three.js** - 3D graphics engine
- **Vite** - Lightning-fast build tool
- **Zustand** - State management
- **TypeScript** - Type-safe development

### Backend

- **Express.js** - REST API server
- **WebSocket (ws)** - Real-time communication
- **PostgreSQL** - Database
- **JWT & bcryptjs** - Authentication & security
- **Node.js** - Runtime

## Project Structure

```
Blood_Frontier-1/
├── client/                 # React frontend application
│   ├── src/
│   │   ├── App.tsx        # Main app component
│   │   ├── main.tsx       # Entry point
│   │   ├── store.ts       # Zustand state management
│   │   ├── index.css      # Styles
│   │   ├── game/
│   │   │   ├── engine.ts  # Game engine logic
│   │   │   └── assetGenerator.ts  # 3D asset generation
│   │   └── UI/            # UI components
│   │       ├── Login.tsx
│   │       ├── MainMenu.tsx
│   │       ├── Matchmaking.tsx
│   │       ├── HUD.tsx
│   │       └── EndMatch.tsx
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── server/                # Express backend
│   ├── src/
│   │   ├── server.ts      # Main server entry
│   │   ├── auth.ts        # Authentication logic
│   │   ├── db.ts          # Database setup
│   │   └── game.ts        # Game logic
│   ├── package.json
│   └── tsconfig.json
│
├── package.json           # Root package for scripts
└── README.md             # This file
```

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm
- PostgreSQL (local or remote)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/YatharthGupta1803/Blood_Frontier-1.git
   cd Blood_Frontier-1
   ```

2. **Install all dependencies**

   ```bash
   npm run install:all
   ```

   This command installs dependencies for:
   - Root workspace
   - Client application
   - Server application

### Configuration

Create a `.env` file in the `server/` directory with:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/blood_frontier
JWT_SECRET=your_secret_key_here
NODE_ENV=development
PORT=5000
```

Create a `.env` file in the `client/` directory with:

```env
VITE_API_URL=http://localhost:5000
```

## Running the Application

### Development Mode (Recommended)

Run both client and server concurrently:

```bash
npm run dev
```

This starts:

- **Client**: http://localhost:3000
- **Server**: http://localhost:5000

### Individual Services

Start server only:

```bash
npm run dev:server
```

Start client only:

```bash
npm run dev:client
```

### Production Build

Build the project:

```bash
npm run build:all
```

Start production server:

```bash
npm run start:server
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login and receive JWT token

### Game

- `WebSocket /ws` - Real-time game connection

## Game Features

- **Login System** - Secure user authentication
- **Main Menu** - Navigate game options
- **Matchmaking** - Find players and join games
- **HUD** - In-game heads-up display
- **3D Rendering** - Real-time gameplay with Three.js
- **Match Results** - End-game statistics

## Development

### TypeScript Compilation

Both client and server are configured with TypeScript:

```bash
# Type checking
npm run type-check
```

### Code Structure

- **Game Engine** (`client/src/game/engine.ts`) - Core gameplay loop
- **Asset Generator** (`client/src/game/assetGenerator.ts`) - Procedural 3D assets
- **Server Logic** (`server/src/game.ts`) - Authoritative game state
- **Database** (`server/src/db.ts`) - PostgreSQL integration

## Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## License

This project is proprietary. All rights reserved.

## Author

**Yatharth Gupta**

- GitHub: [@YatharthGupta1803](https://github.com/YatharthGupta1803)
- Repository: [Blood_Frontier-1](https://github.com/YatharthGupta1803/Blood_Frontier-1)

## Support

For issues, feature requests, or questions, please open an issue on GitHub.

---

Built with ❤️ using TypeScript, React, and Three.js
