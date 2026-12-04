import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Drive from './pages/Drive';
import { getToken, clearToken } from './services/api';

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getToken();

    if (!token) {
      setChecking(false);
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1])) as { sub: string; exp?: number };
      const now = Math.floor(Date.now() / 1000);

      if (payload.exp !== undefined && payload.exp < now) {
        clearToken();
        setChecking(false);
        return;
      }

      setCurrentUser(payload.sub);
      setAuthenticated(true);
    } catch {
      clearToken();
    } finally {
      setChecking(false);
    }
  }, []);

  const handleLoginSuccess = (token: string, username: string) => {
    void token; // token is already stored in localStorage by login()
    setCurrentUser(username);
    setAuthenticated(true);
  };

  const handleLogout = () => {
    clearToken();
    setAuthenticated(false);
    setCurrentUser(null);
  };

  if (checking) {
    return <div style={styles.root} />;
  }

  if (!authenticated || !currentUser) {
    return (
      <div style={styles.root}>
        <Login onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  return (
    <div style={styles.root}>
      <Drive currentUser={currentUser} onLogout={handleLogout} />
    </div>
  );
}

const styles = {
  root: {
    background: '#0f1117',
    minHeight: '100vh',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: '#ffffff',
    margin: 0,
    padding: 0,
  },
};
