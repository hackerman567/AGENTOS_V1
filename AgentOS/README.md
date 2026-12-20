# AgentOS

AgentOS is an advanced, emotionally-aware cognitive orchestration platform for AI agents. Built with a robust modern architecture, it allows developers and users to build, monitor, and deploy complex AI agent pipelines via a dynamic drag-and-drop Composer interface, complete with real-time Swarm Synchrony telemetry and intelligence routing.

## Project Structure

The repository is neatly separated into **frontend** and **backend** applications. This microservice-like structure guarantees scalability, isolation of concerns, and ease of deployment.

```text
AgentOS/
├── backend/                  # FastAPI Python Backend
│   ├── main.py               # Application entrypoint & REST API endpoints
│   ├── agent_registry.py     # Core agent schema models and routing logic
│   ├── marketplace_store.py  # Marketplace logic and mock DB
│   ├── pipeline_store.py     # Graph/DAG processing for pipelines
│   ├── synchrony_engine.py   # Swarm emotional alignment engine
│   ├── emotion_service.py    # Emotive memory parsing layer
│   ├── groq_service.py       # LLM intelligence layer integration
│   ├── requirements.txt      # Python dependencies
│   └── tests/                # Pytest suites
│
├── frontend/                 # React + Vite Frontend
│   ├── src/
│   │   ├── components/       # Reusable UI components (GlassCards, Navbar, EmotionBadge)
│   │   ├── pages/            # Main application views (Composer, Marketplace, IntelligenceChat)
│   │   ├── store/            # Zustand global state (Agent, Marketplace, Session stores)
│   │   └── App.tsx           # React Router setup
│   ├── server.ts             # Express wrapper for Vite proxy and Gemini/Veo capabilities
│   ├── package.json          # Node dependencies
│   ├── vite.config.ts        # Vite build & proxy settings (routes /api to backend)
│   └── index.html            # HTML Entrypoint
│
└── README.md                 # Project documentation
```

## Architecture Overview

### 1. The FastAPI Backend
The backend operates entirely in **Python** using `FastAPI` to provide blazing-fast performance.
- **REST APIs**: Provides endpoints to manage users, pipelines, marketplace listings, and swarm telemetry.
- **Synchrony Engine**: Calculates the overall "Mood" and "Coherence" of the swarm based on individual agent latencies and usage flags.
- **Intelligence Layer**: Uses `Groq` and `Gemini` via `groq_service.py` to intelligently answer user queries with emotionally-aware responses.

### 2. The React Frontend
The user interface is powered by **React** and **Vite**, featuring a visually striking, dimensionally-styled dark mode theme.
- **State Management**: Zustand is used for lightweight, fast state sharing across complex components like the DAG composer.
- **Visual Composer**: Integrates `@xyflow/react` (React Flow) for a smooth drag-and-drop pipeline building experience. The UI features cycle detection to prevent circular dependencies.
- **Express Proxy (`server.ts`)**: The frontend uses a local Express server to host the Vite middleware and safely wrap highly-specific generative UI tasks (like Veo video generation and Gemini image previews). Vite seamlessly proxies all core data requests (`/api/*`) directly to the FastAPI backend.

## Local Setup & Development

You can run the full-stack locally in two separate terminals.

### Step 1: Start the Backend (FastAPI)
Navigate to the `backend/` directory, install requirements, and run the Python server on port 8000:
```bash
cd backend
pip install -r requirements.txt
python main.py
```

### Step 2: Start the Frontend (Vite + Express)
Navigate to the `frontend/` directory, install dependencies, and start the frontend development server on port 3000:
```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. The frontend will automatically proxy backend requests to `http://localhost:8000`.

## Hackathon Features
- **Swarm Composer**: Drag and drop agents to create a connected cognitive pipeline. Built-in cycle detection!
- **Marketplace**: Browse, install, and review AI agents.
- **Swarm Observatory**: Real-time telemetry monitoring the "emotional coherence" of your deployed agents.
- **Intelligence Layer**: Ask questions to a metaprompted AI that understands the emotional context of your current platform session.
