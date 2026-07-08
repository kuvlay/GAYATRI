import { useEffect, useRef, useState } from 'react';
import './App.css';
import { io } from 'socket.io-client';

const getCurrentTime = () =>
  new Intl.DateTimeFormat('en', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date());

const starterMessages = [
  {
    id: 1,
    text: 'Hello! How can I assist you today?',
    sender: 'assistant',
    timestamp: getCurrentTime(),
  },
];

function formatInlineText(text) {
  const parts = text.split(/(\*\*.*?\*\*)/g);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    return <span key={index}>{part}</span>;
  });
}

function FormattedMessage({ text }) {
  const lines = text.split('\n');
  const elements = [];

  let listItems = [];
  let listType = null;

  const flushList = () => {
    if (listItems.length === 0) return;

    if (listType === 'ol') {
      elements.push(
        <ol className="formatted-list" key={`ol-${elements.length}`}>
          {listItems}
        </ol>
      );
    } else {
      elements.push(
        <ul className="formatted-list" key={`ul-${elements.length}`}>
          {listItems}
        </ul>
      );
    }

    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    if (!line) {
      flushList();
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    const numberMatch = line.match(/^\d+[.)]\s+(.*)$/);

    if (bulletMatch) {
      if (listType && listType !== 'ul') flushList();
      listType = 'ul';

      listItems.push(
        <li key={index}>{formatInlineText(bulletMatch[1])}</li>
      );
      return;
    }

    if (numberMatch) {
      if (listType && listType !== 'ol') flushList();
      listType = 'ol';

      listItems.push(
        <li key={index}>{formatInlineText(numberMatch[1])}</li>
      );
      return;
    }

    flushList();

    if (line.startsWith('### ')) {
      elements.push(
        <h3 className="formatted-heading-small" key={index}>
          {formatInlineText(line.replace('### ', ''))}
        </h3>
      );
      return;
    }

    if (line.startsWith('## ')) {
      elements.push(
        <h2 className="formatted-heading" key={index}>
          {formatInlineText(line.replace('## ', ''))}
        </h2>
      );
      return;
    }

    elements.push(
      <p className="formatted-paragraph" key={index}>
        {formatInlineText(line)}
      </p>
    );
  });

  flushList();

  return <div className="formatted-message">{elements}</div>;
}

function App() {
  const [input, setInput] = useState('');
  const [conversationHistory, setConversationHistory] =
    useState(starterMessages);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const chatEndRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = io('http://localhost:3000');

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('✅ Connected to backend:', socket.id);
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from backend');
      setIsConnected(false);
    });

    socket.on('ai-message-response', (data) => {
      console.log('🤖 Response from backend:', data.response);

      const assistantMessage = {
        id: Date.now(),
        text: data.response || 'No response received from backend.',
        sender: 'assistant',
        timestamp: getCurrentTime(),
      };

      setConversationHistory((currentHistory) => [
        ...currentHistory,
        assistantMessage,
      ]);

      setIsBotTyping(false);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('ai-message-response');
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationHistory, isBotTyping]);

  const handleSend = (event) => {
    event.preventDefault();

    const trimmedInput = input.trim();

    if (!trimmedInput) return;

    const userMessage = {
      id: Date.now(),
      text: trimmedInput,
      sender: 'user',
      timestamp: getCurrentTime(),
      status: 'Message read',
    };

    setConversationHistory((currentHistory) => [
      ...currentHistory,
      userMessage,
    ]);

    setInput('');
    setIsBotTyping(true);

    if (!socketRef.current || !socketRef.current.connected) {
      const errorMessage = {
        id: Date.now() + 1,
        text: 'Backend se connection nahi ho pa raha. Please server check karo.',
        sender: 'assistant',
        timestamp: getCurrentTime(),
      };

      setConversationHistory((currentHistory) => [
        ...currentHistory,
        errorMessage,
      ]);

      setIsBotTyping(false);
      return;
    }

    socketRef.current.emit('ai-message', {
      prompt: trimmedInput,
    });
  };

  return (
    <main className="chat-page">
      <section className="chat-app" aria-label="AI chatbot">
        <header className="chat-header">
          <div className="header-inner">
            <div className="brand-area">
              <div className="brand-icon">🤖</div>

              <div>
                <h1>AI Assistant</h1>
                <p>
                  {isConnected
                    ? '🟢 Backend connected'
                    : '🔴 Backend not connected'}
                </p>
              </div>
            </div>

            <nav className="chat-tabs">
              <button className="tab-button active" type="button">
                💬 Chat
              </button>

              <button className="tab-button" type="button">
                🔍 Helpdesk
              </button>
            </nav>
          </div>
        </header>

        <section className="chat-body">
          <div className="messages-wrap">
            {conversationHistory.map((chatMessage) => (
              <article
                className={`message-block ${
                  chatMessage.sender === 'user'
                    ? 'message-block-user'
                    : 'message-block-assistant'
                }`}
                key={chatMessage.id}
              >
                {chatMessage.sender === 'assistant' && (
                  <div className="bot-avatar">🤖</div>
                )}

                <div className="message-content">
                  <div className="message-name">
                    {chatMessage.sender === 'user' ? 'You' : 'Bot'}
                  </div>

                  <div
                    className={`message-bubble ${
                      chatMessage.sender === 'user'
                        ? 'user-bubble'
                        : 'assistant-bubble'
                    }`}
                  >
                    {chatMessage.sender === 'assistant' ? (
                      <FormattedMessage text={chatMessage.text} />
                    ) : (
                      chatMessage.text
                    )}
                  </div>

                  <div className="message-meta">
                    <span>{chatMessage.timestamp}</span>

                    {chatMessage.status && (
                      <>
                        <span>✓</span>
                        <span>{chatMessage.status}</span>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}

            {isBotTyping && (
              <article className="message-block message-block-assistant">
                <div className="bot-avatar">🤖</div>

                <div className="message-content">
                  <div className="message-name">Bot</div>

                  <div className="typing-bubble">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </article>
            )}

            <div ref={chatEndRef}></div>
          </div>
        </section>

        <footer className="chat-footer">
          <form className="chat-composer" onSubmit={handleSend}>
            <div className="composer-tools">
              <button type="button">😊</button>
              <button type="button">📎</button>
              <button type="button">⭐</button>
            </div>

            <input
              aria-label="Type your message"
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type your question here..."
              type="text"
              value={input}
            />

            <button
              className="send-button"
              disabled={!input.trim()}
              type="submit"
            >
              ➤
            </button>
          </form>
        </footer>
      </section>
    </main>
  );
}

export default App;