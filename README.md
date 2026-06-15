# Muk AI: Real-Time AI Pipeline Visualizer & Chatbot 🚀

Muk AI is a sophisticated, full-stack AI demonstration platform that pulls back the curtain on Large Language Model (LLM) interactions. It features a high-performance chatbot powered by **Claude Opus 4.7** and a unique, live **Pipeline Visualizer** that tracks every stage of an AI request in real-time.

Designed for developers, educators, and AI enthusiasts, this project illustrates the "black box" of AI processing—from initial prompt assembly to streaming responses and token usage telemetry.

---

## ✨ Key Features

- **Live Pipeline Telemetry:** Watch the request travel through 5 distinct stages (Request, Assembly, Payload, Response, Final Output).
- **Muk AI Chat Interface:** A sleek, modern chat UI optimized for speed and clarity.
- **Streaming Responses:** Real-time AI response streaming using Server-Sent Events (SSE).
- **Infrastructure Insights:** Track TTFB (Time to First Byte), token counts, and API latency.
- **Mock RAG Simulation:** Visualizes how Vector Database (VDB) searches integrate into the AI lifecycle.

---

## 🛠️ Tech Stack

- **Backend:** [Node.js](https://nodejs.org/) & [Express](https://expressjs.com/)
- **LLM Provider:** [Anthropic Claude API](https://www.anthropic.com/) (`claude-opus-4-7`)
- **Real-Time Data:** [WebSockets (ws)](https://github.com/websockets/ws) for pipeline broadcasting
- **Streaming:** [Server-Sent Events (SSE)](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events) for message generation
- **Frontend:** Vanilla JavaScript, HTML5, and CSS3 (No framework overhead)

---

## 🔄 Application Request Flow

The system follows a transparent pipeline architecture to process every user interaction:

1.  **Incoming Request:** The server receives the user message via a POST request, validates input, and generates a unique Request ID.
2.  **Prompt Assembly:** The system merges the **System Prompt** with conversation history and the new message, preparing the context for the LLM.
3.  **Outgoing API Payload:** The final JSON payload (model parameters, token limits, etc.) is constructed and sent to the Anthropic API.
4.  **AI Response (Streaming):** As the first byte arrives, the server calculates TTFB and begins streaming text chunks back to the UI while broadcasting status via WebSockets.
5.  **Final Output:** Once the stream completes, the system captures metadata including total tokens used, stop reasons, and total latency.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Anthropic API Key

### Installation

1. **Clone the repository:**
   ```bash
   git clone git@github.com:lemukarram/ai-chatbot-pipeline-visualizer.git
   cd ai-chatbot-pipeline-visualizer
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set your API Key:**
   ```bash
   export ANTHROPIC_API_KEY='your_api_key_here'
   ```

4. **Start the server:**
   ```bash
   npm start
   ```

5. **Open the Dashboard:**
   - **Visualizer:** `http://localhost:3000/visualizer.html`
   - **Chatbot:** `http://localhost:3000/chatbot.html`

---

## 📂 Project Structure

- `server.js`: Express server & WebSocket orchestrator.
- `visualizer.html`: The live dashboard for request telemetry.
- `chatbot.html`: The user-facing Muk AI interface.
- `public/`: Assets and styling.

---

Developed with ❤️ by **Muk**.
