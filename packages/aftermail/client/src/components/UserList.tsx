import { useState, useEffect } from 'react';
import { fetchUsers } from '../services/api';

interface UserListProps {
  currentUser: string;
  selectedPeer: string | null;
  onSelectPeer: (peer: string) => void;
}

export default function UserList({ currentUser, selectedPeer, onSelectPeer }: UserListProps) {
  const [users, setUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const list = await fetchUsers();
        setUsers(list);
      } catch {
        setError('Failed to load users');
      } finally {
        setLoading(false);
      }
    };
    load();
    // Refresh user list every 30 seconds
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Users</h2>
        <div style={styles.currentUser}>
          <div style={styles.avatar}>{currentUser[0].toUpperCase()}</div>
          <span style={styles.username}>{currentUser}</span>
        </div>
      </div>

      {loading && <p style={styles.hint}>Loading...</p>}
      {error && <p style={styles.errorText}>{error}</p>}

      {!loading && users.length === 0 && (
        <p style={styles.hint}>No other users registered yet.</p>
      )}

      <div style={styles.list}>
        {users.map((user) => (
          <button
            key={user}
            onClick={() => onSelectPeer(user)}
            style={{
              ...styles.userItem,
              ...(selectedPeer === user ? styles.userItemActive : {}),
            }}
          >
            <div style={{
              ...styles.peerAvatar,
              background: stringToColor(user),
            }}>
              {user[0].toUpperCase()}
            </div>
            <span style={styles.peerName}>{user}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function stringToColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 60%, 35%)`;
}

const styles = {
  container: {
    width: '240px',
    minWidth: '240px',
    background: 'rgba(255, 255, 255, 0.03)',
    borderRight: '1px solid rgba(255, 255, 255, 0.08)',
    display: 'flex',
    flexDirection: 'column' as const,
    overflow: 'hidden',
  },
  header: {
    padding: '1.25rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
  },
  title: {
    color: '#94a3b8',
    fontSize: '0.75rem',
    fontWeight: '600',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.1em',
    margin: '0 0 1rem 0',
  },
  currentUser: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#ffffff',
    fontWeight: '700',
    fontSize: '0.875rem',
    flexShrink: 0,
  },
  username: {
    color: '#e2e8f0',
    fontSize: '0.875rem',
    fontWeight: '500',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  list: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: '0.5rem',
  },
  userItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    width: '100%',
    padding: '0.75rem',
    border: 'none',
    borderRadius: '8px',
    background: 'transparent',
    cursor: 'pointer',
    transition: 'background 0.15s',
    textAlign: 'left' as const,
    marginBottom: '2px',
  },
  userItemActive: {
    background: 'rgba(99, 102, 241, 0.15)',
  },
  peerAvatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#ffffff',
    fontWeight: '700',
    fontSize: '0.875rem',
    flexShrink: 0,
  },
  peerName: {
    color: '#94a3b8',
    fontSize: '0.875rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  hint: {
    color: '#475569',
    fontSize: '0.75rem',
    textAlign: 'center' as const,
    padding: '1rem',
    margin: 0,
  },
  errorText: {
    color: '#fca5a5',
    fontSize: '0.75rem',
    textAlign: 'center' as const,
    padding: '0.5rem 1rem',
    margin: 0,
  },
};
