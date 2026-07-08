require('dotenv').config();

const app = require('./src/app');
const { createServer } = require('http');
const { Server } = require('socket.io');
const generateResponse = require('./src/service/ai.service');

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

const history = [];

io.on('connection', (socket) => {
  console.log('✅ A user connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('❌ A user disconnected:', socket.id);
  });

  socket.on('ai-message', async (data) => {
    try {
      console.log('📩 Received AI message from frontend:', data.prompt);

      const formattedPrompt = `
You are a helpful AI assistant.

Answer the user's question in a clean, readable, and well-structured format.

Formatting rules:
- Start with a clear direct answer.
- Do not write one huge paragraph.
- Use short paragraphs.
- Use bullet points when useful.
- Use numbered steps if the user is asking "how to".
- Highlight important words using **bold**.
- If the user asks in Hindi or Hinglish, answer in simple Hinglish.
- If the user asks in English, answer in simple English.
- Make the answer student-friendly and easy to understand.
- Avoid unnecessary long explanation unless needed.

User question:
${data.prompt}
`;

      history.push({
        role: 'user',
        parts: [{ text: formattedPrompt }],
      });

      const response = await generateResponse(history);

      console.log('🤖 AI response:', response);

      history.push({
        role: 'model',
        parts: [{ text: response }],
      });

      socket.emit('ai-message-response', {
        response,
      });
    } catch (error) {
      console.error('❌ Error while generating AI response:', error);

      socket.emit('ai-message-response', {
        response:
          'Backend me kuch error aa gaya. Please VS Code terminal check karo.',
      });
    }
  });
});

httpServer.listen(3000, () => {
  console.log('🚀 Server is running on port 3000');
});