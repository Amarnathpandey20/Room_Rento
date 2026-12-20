import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { DEFAULT_HOST_AVATAR } from '../utils/format';

export default function ChatModal({ isOpen, listing, onClose }) {
  const { showToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const threadRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !listing) return;

    let cancelled = false;
    setLoading(true);
    setError(false);

    apiFetch(`/api/messages/${listing.id}`)
      .then((data) => {
        if (!cancelled) {
          setMessages(data.messages || []);
        }
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    return () => {
      cancelled = true;
      clearTimeout(focusTimer);
    };
  }, [isOpen, listing]);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages]);

  if (!isOpen || !listing) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setText('');
    setSending(true);
    try {
      const data = await apiFetch(`/api/messages/${listing.id}`, {
        method: 'POST',
        body: { message: trimmed }
      });

      if (data.userMessage) {
        setMessages((prev) => [...prev, data.userMessage]);
      }
      if (data.hostMessage) {
        setMessages((prev) => [...prev, data.hostMessage]);
      }
    } catch (err) {
      setText(trimmed);
      showToast(`Failed to send message: ${err.message}`, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="modal-overlay modal-overlay--open"
      id="chatModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card--chat">
        <div className="chat-header">
          <div className="chat-header__profile">
            <img
              src={listing.host_avatar || DEFAULT_HOST_AVATAR}
              alt={listing.host_name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = DEFAULT_HOST_AVATAR;
              }}
            />
            <div>
              <h3>{listing.host_name}</h3>
              <p>
                <span className="status-dot" /> Host Messaging
              </p>
            </div>
          </div>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="chat-thread" id="chatThread" ref={threadRef}>
          {loading ? (
            <p style={{ color: 'var(--color-gray-500)', textAlign: 'center', margin: 'auto' }}>
              Loading messages...
            </p>
          ) : error ? (
            <p style={{ color: 'var(--color-rose-500)', textAlign: 'center', margin: 'auto' }}>
              Could not load messages.
            </p>
          ) : messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--color-gray-500)', margin: 'auto' }}>
              <p>No messages yet.</p>
              <p style={{ fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                Send a message to introduce yourself to the host!
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const mine = msg.sender_type === 'user';
              const timeStr = msg.created_at
                ? new Date(msg.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : 'Just now';

              return (
                <div
                  key={msg.id}
                  className={`chat-message ${mine ? 'chat-message--mine' : 'chat-message--theirs'}`}
                >
                  <img
                    className="chat-avatar"
                    alt={msg.sender_name || 'Sender'}
                    src={msg.sender_avatar || DEFAULT_HOST_AVATAR}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_HOST_AVATAR;
                    }}
                  />
                  <div>
                    <div className="chat-bubble">{msg.message}</div>
                    <div className="chat-meta">
                      {mine ? 'You' : msg.sender_name} • {timeStr}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form className="chat-input-row" id="chatForm" onSubmit={handleSend}>
          <input
            ref={inputRef}
            type="text"
            id="chatInput"
            placeholder="Type a message to the host..."
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" className="chat-send-btn" aria-label="Send message" disabled={sending}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
