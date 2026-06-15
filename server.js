const express = require('express');
const { WebSocketServer } = require('ws');
const http = require('http');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
const anthropic = new Anthropic();

app.use(express.json());
app.use(express.static(path.join(__dirname)));

const SYSTEM_PROMPT = `You are Muk AI, a helpful and friendly AI assistant. You provide clear, concise, and accurate responses. You are knowledgeable across many domains and always aim to be genuinely useful. Keep responses conversational but informative.`;

function broadcast(event) {
  const msg = JSON.stringify(event);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(msg);
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'connected', ts: Date.now() }));
});

app.post('/api/chat', async (req, res) => {
  const { message, history = [] } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });

  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const t0 = Date.now();

  // Stage 1: Incoming Request
  broadcast({
    type: 'pipeline_event',
    stage: 'incoming_request',
    requestId,
    ts: t0,
    duration: 0,
    data: {
      message,
      historyTurns: history.length,
      characterCount: message.length,
      wordCount: message.trim().split(/\s+/).filter(Boolean).length,
    }
  });

  await sleep(50);
  const t1 = Date.now();

  // Build messages array
  const messages = [
    ...history,
    { role: 'user', content: message }
  ];

  // Stage 2: Prompt Assembly
  broadcast({
    type: 'pipeline_event',
    stage: 'prompt_assembly',
    requestId,
    ts: t1,
    duration: t1 - t0,
    data: {
      systemPrompt: SYSTEM_PROMPT,
      systemPromptTokenEstimate: Math.ceil(SYSTEM_PROMPT.split(/\s+/).length * 1.3),
      historyMessages: history,
      userMessage: message,
      totalMessages: messages.length,
    }
  });

  await sleep(50);
  const t2 = Date.now();

  const apiPayload = {
    model: 'claude-opus-4-7',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages,
    stream: true,
  };

  // Stage 3: Outgoing API Payload
  broadcast({
    type: 'pipeline_event',
    stage: 'api_payload',
    requestId,
    ts: t2,
    duration: t2 - t1,
    data: apiPayload
  });

  // SSE setup
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  let firstChunk = true;
  let fullText = '';
  let t3 = null;

  try {
    const stream = anthropic.messages.stream({
      model: 'claude-opus-4-7',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages,
    });

    stream.on('text', (text) => {
      if (firstChunk) {
        firstChunk = false;
        t3 = Date.now();

        // Stage 4: AI Response (first chunk)
        broadcast({
          type: 'pipeline_event',
          stage: 'ai_response',
          requestId,
          ts: t3,
          duration: t3 - t2,
          data: {
            firstChunk: text,
            streaming: true,
            ttfb: t3 - t2,
          }
        });
      }

      fullText += text;
      res.write(`data: ${JSON.stringify({ type: 'text', text })}\n\n`);
    });

    const finalMessage = await stream.finalMessage();
    const t4 = Date.now();

    // Stage 5: Final Output
    broadcast({
      type: 'pipeline_event',
      stage: 'final_output',
      requestId,
      ts: t4,
      duration: t4 - (t3 || t2),
      data: {
        fullText,
        usage: finalMessage.usage,
        stopReason: finalMessage.stop_reason,
        totalDuration: t4 - t0,
        model: finalMessage.model,
      }
    });

    res.write(`data: ${JSON.stringify({ type: 'done', usage: finalMessage.usage, stopReason: finalMessage.stop_reason })}\n\n`);
    res.end();

  } catch (err) {
    console.error('API error:', err);
    broadcast({ type: 'pipeline_error', requestId, ts: Date.now(), error: err.message });
    res.write(`data: ${JSON.stringify({ type: 'error', error: err.message })}\n\n`);
    res.end();
  }
});

// Mock vector search endpoint for VDB demo card
app.get('/api/vector-search', async (req, res) => {
  const query = req.query.q || 'sample query';
  await sleep(80);

  res.json({
    query,
    embedding: Array.from({ length: 8 }, () => parseFloat((Math.random() * 2 - 1).toFixed(4))),
    results: [
      { id: 'doc_001', text: 'Relevant document excerpt about the queried topic...', score: 0.94, metadata: { source: 'knowledge_base', chunk: 3 } },
      { id: 'doc_047', text: 'Another related passage from the document corpus...', score: 0.87, metadata: { source: 'knowledge_base', chunk: 12 } },
      { id: 'doc_103', text: 'Supporting context from a different document section...', score: 0.81, metadata: { source: 'faq_docs', chunk: 7 } },
    ],
    latencyMs: 80,
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Chatbot:    http://localhost:${PORT}/chatbot.html`);
  console.log(`Visualizer: http://localhost:${PORT}/visualizer.html`);
});
