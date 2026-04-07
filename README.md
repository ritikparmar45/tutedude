# Virtual Cosmos 🚀

A real-time 2D virtual environment with proximity-based chat.

## Features

- **2D Canvas Rendering**: Built with PixiJS for smooth performance.
- **Real-time Multiplayer**: Powered by Socket.IO for seamless position syncing.
- **Proximity Chat**: Automatically join chat rooms when near other explorers.
- **Unique Avatars**: Customizable explorer names and colors.
- **Persistent State**: MongoDB integration for user session data.

## Tech Stack

- **Frontend**: React (Vite), PixiJS, Tailwind CSS, Socket.IO Client.
- **Backend**: Node.js, Express, Socket.IO, MongoDB (Mongoose).

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (Running locally or MongoDB Atlas)

### Installation

1. **Clone the repository** (if applicable) or navigate to the project folder.

2. **Backend Setup**:
   ```bash
   cd backend
   npm install
   ```
   - Create a `.env` file in `backend/` with:
     ```env
     PORT=5000
     MONGODB_URI=mongodb://localhost:27017/virtual_cosmos
     ```

3. **Frontend Setup**:
   ```bash
   cd frontend
   npm install
   ```

### Running the App

1. **Start the Backend**:
   ```bash
   cd backend
   npm run dev # or node src/index.js
   ```

2. **Start the Frontend**:
   ```bash
   cd frontend
   npm run dev
   ```

3. Open your browser and navigate to `http://localhost:5173`.

## Proximity Logic

- **Detection**: Users within 150px of each other are considered "nearby".
- **Chat Rooms**: A private Socket.IO room is created between pairs of nearby users.
- **UI**: The chat panel appears automatically when you are close to someone.

## Folder Structure

```text
├── backend/
│   ├── src/
│   │   ├── models/        # MongoDB Schemas
│   │   ├── sockets/       # Socket.IO logic & Proximity
│   │   └── index.js       # Express entry point
│   └── .env               # Environment variables
└── frontend/
    ├── src/
    │   ├── components/    # React components (GameCanvas, ChatPanel)
    │   ├── game/          # PixiJS Manager & Logic
    │   └── App.jsx        # Main state & Socket orchestration
    ├── tailwind.config.js # Styling configuration
    └── index.html
```

## License

MIT
