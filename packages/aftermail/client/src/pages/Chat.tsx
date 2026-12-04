import { useState } from 'react';
import UserList from '../components/UserList';
import MessagePanel from '../components/MessagePanel';

interface ChatProps {
  currentUser: string;
  onLogout: () => void;
}

export default function Chat({ currentUser, onLogout }: ChatProps) {
  const [selectedPeer, setSelectedPeer] = useState<string | null>(null);

  return (
    <div style={styles.container}>
      <UserList
        currentUser={currentUser}
        selectedPeer={selectedPeer}
        onSelectPeer={setSelectedPeer}
      />
      <div style={styles.main}>
        {selectedPeer ? (
          <MessagePanel currentUser={currentUser} peer={selectedPeer} />
        ) : (
          <div style={styles.empty}>
            <div style={styles.emptyIcon}>✉</div>
            <h2 style={styles.emptyTitle}>AfterMail</h2>
            <p style={styles.emptyText}>Select a user to start messaging</p>
            <p style={styles.emptyHint}>Messages are delivered privately over your local network</p>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    height: '100vh',
    overflow: 'hidden',
    background: '#0f172a',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  main: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
  },
  empty: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1rem',
  },
  emptyIcon: {
    fontSize: '3rem',
    opacity: 0.3,
  },
  emptyTitle: {
    color: '#e2e8f0',
    fontSize: '1.5rem',
    fontWeight: '600',
    margin: 0,
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: '0.875rem',
    margin: 0,
  },
  emptyHint: {
    color: '#475569',
    fontSize: '0.75rem',
    margin: 0,
  },
};
