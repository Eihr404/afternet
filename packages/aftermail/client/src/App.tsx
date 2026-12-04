import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Chat from './pages/Chat';
import { getToken, clearToken } from './services/api';
import { connectSocket, disconnectSocket, getSocket } from './services/socket';

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    // Decode JWT client-side to get username and check expiry
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const now = Math.floor(Date.now() / 1000);

      if (payload.exp && payload.exp < now) {
        // Token expired
        clearToken();
        return;
      }

      setCurrentUser(payload.sub);
      setAuthenticated(true);

      // Connect Socket.IO
      const socket = connectSocket(token);
      setSocketConnected(socket.connected);

      socket.on('connect', () => setSocketConnected(true));
      socket.on('disconnect', () => setSocketConnected(false));
    } catch {
      clearToken();
    }
  }, []);

  const handleLoginSuccess = (token: string, username: string) => {
    setCurrentUser(username);
    setAuthenticated(true);

    const socket = connectSocket(token);
    setSocketConnected(socket.connected);

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));
  };

  const handleLogout = () => {
    clearToken();
    disconnectSocket();
    setAuthenticated(false);
    setCurrentUser(null);
    setSocketConnected(false);
  };

  if (!authenticated || !currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div style={styles.container}>
      {!socketConnected && (
        <div style={styles.banner}>
          <span style={styles.bannerDot}>●</span>
          Reconnecting to server...
        </div>
      )}
      <Chat currentUser={currentUser} onLogout={handleLogout} />
    </div>
  );
}

const styles = {
  container: {
    position: 'relative' as const,
    width: '100%',
    height: '100vh',
  },
  banner: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    background: 'rgba(234, 179, 8, 0.15)',
    borderBottom: '1px solid rgba(234, 179, 8, 0.3)',
    color: '#fbbf24',
    fontSize: '0.75rem',
    padding: '0.5rem 1rem',
    textAlign: 'center' as const,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  },
  bannerDot: {
    animation: 'pulse 1.5s infinite',
  },
};
