import { useState, useEffect, useRef } from 'react';
import { fetchMessages, Message } from '../services/api';
import { getSocket } from '../services/socket';

interface MessagePanelProps {
  currentUser: string;
  peer: string;
}

export default function MessagePanel({ currentUser, peer }: MessagePanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load history when peer changes
  useEffect(() => {
    setLoading(true);
    setMessages([]);
    fetchMessages(peer)
      .then(setMessages)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [peer]);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Listen for real-time messages from this peer
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handler = (payload: { id: number; from: string; to: string; body: string; created_at: number }) => {
      if (payload.from === peer || payload.to === peer) {
        setMessages(prev => [...prev, {
          id: payload.id,
          sender: payload.from,
          recipient: payload.to,
          body: payload.body,
          created_at: payload.created_at,
        }]);
      }
    };

    socket.on('private-message', handler);
    return () => { socket.off('private-message', handler); };
  }, [peer]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = input.trim();
    if (!body) return;

    const socket = getSocket();
    if (!socket) return;

    setSending(true);
    socket.emit('send-message', { to: peer, body });
    setInput('');

    // Optimistically add the sent message to the UI
    const optimistic: Message = {
      id: Date.now(),
      sender: currentUser,
      recipient: peer,
      body,
      created_at: Math.floor(Date.now() / 1000),
    };
    setMessages(prev => [...prev, optimistic]);
    setSending(false);
  };

  const formatTime = (ts: number): string => {
    return new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.peerName}>{peer}</h2>
      </div>

      <div style={styles.messages}>
        {loading && <p style={styles.hint}>Loading conversation...</p>}

        {!loading && messages.length === 0 && (
          <p style={styles.hint}>No messages yet. Say hello!</p>
        )}

        {messages.map((msg, idx) => {
          const isMine = msg.sender === currentUser;
          return (
            <div
              key={`${msg.id}-${idx}`}
              style={{
                ...styles.messageRow,
                justifyContent: isMine ? 'flex-end' : 'flex-start',
              }}
            >
              <div
                style={{
                  ...styles.bubble,
                  ...(isMine ? styles.bubbleMine : styles.bubbleTheirs),
                }}
              >
                <div style={styles.bubbleBody}>{msg.body}</div>
                <div style={styles.bubbleTime}>{formatTime(msg.created_at)}</div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} style={styles.inputArea}>
        <input
          type="text"
          placeholder={`Message ${peer}...`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={styles.input}
          disabled={sending}
        />
        <button
          type="submit"
          style={{ ...styles.sendButton, ...((!input.trim() || sending) ? styles.sendButtonDisabled : {}) }}
          disabled={!input.trim() || sending}
        >
          Send
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    overflow: 'hidden',
  },
  header: {
    padding: '1rem 1.5rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    background: 'rgba(255, 255, 255, 0.02)',
  },
  peerName: {
    color: '#e2e8f0',
    fontSize: '1rem',
    fontWeight: '600',
    margin: 0,
  },
  messages: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: '1rem 1.5rem',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.5rem',
  },
  messageRow: {
    display: 'flex',
  },
  bubble: {
    maxWidth: '70%',
    padding: '0.625rem 0.875rem',
    borderRadius: '12px',
    wordBreak: 'break-word' as const,
  },
  bubbleMine: {
    background: 'rgba(99, 102, 241, 0.25)',
    borderBottomRightRadius: '4px',
  },
  bubbleTheirs: {
    background: 'rgba(255, 255, 255, 0.07)',
    borderBottomLeftRadius: '4px',
  },
  bubbleBody: {
    color: '#e2e8f0',
    fontSize: '0.875rem',
    lineHeight: '1.5',
  },
  bubbleTime: {
    color: '#475569',
    fontSize: '0.7rem',
    textAlign: 'right' as const,
    marginTop: '0.25rem',
  },
  inputArea: {
    padding: '1rem 1.5rem',
    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
    display: 'flex',
    gap: '0.75rem',
    background: 'rgba(255, 255, 255, 0.02)',
  },
  input: {
    flex: 1,
    padding: '0.75rem 1rem',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '8px',
    background: 'rgba(255, 255, 255, 0.05)',
    color: '#ffffff',
    fontSize: '0.875rem',
    outline: 'none',
  },
  sendButton: {
    padding: '0.75rem 1.25rem',
    border: 'none',
    borderRadius: '8px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: '#ffffff',
    fontWeight: '600',
    fontSize: '0.875rem',
    cursor: 'pointer',
    flexShrink: 0,
  },
  sendButtonDisabled: {
    opacity: 0.4,
    cursor: 'not-allowed',
  },
  hint: {
    color: '#475569',
    fontSize: '0.875rem',
    textAlign: 'center' as const,
    margin: 'auto',
    padding: '1rem',
  },
};
