import { useState, useEffect } from 'react';
import { fetchFiles, downloadFile, FileMetadata } from '../services/api';
import FileList from '../components/FileList';
import UploadPanel from '../components/UploadPanel';

interface DriveProps {
  currentUser: string;
  onLogout: () => void;
}

export default function Drive({ currentUser, onLogout }: DriveProps) {
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const loadFiles = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchFiles();
      setFiles(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load files');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFiles();
  }, []);

  const handleDownload = async (file: FileMetadata) => {
    setDownloadingId(file.id);
    setError('');
    try {
      await downloadFile(file.id, file.original_name);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div style={styles.root}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.hexIcon}>⬡</span>
          <span style={styles.appName}>AfterDrive</span>
          <span style={styles.powered}>Powered by AfterNet Core</span>
        </div>
        <div style={styles.headerRight}>
          <span style={styles.username}>{currentUser}</span>
          <button onClick={onLogout} style={styles.logoutBtn}>
            Logout
          </button>
        </div>
      </header>

      {/* Error banner */}
      {error && (
        <div style={styles.errorBanner}>
          <span style={styles.errorDot}>●</span>
          {error}
        </div>
      )}

      {/* Main content */}
      <main style={styles.main}>
        <div style={styles.uploadSection}>
          <UploadPanel onUploadSuccess={loadFiles} />
        </div>
        <div style={styles.listSection}>
          <div style={styles.listCard}>
            <h2 style={styles.sectionTitle}>Shared Files</h2>
            <FileList
              files={files}
              loading={loading}
              onDownload={(file) => { void handleDownload(file); }}
              downloadingId={downloadingId}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

const styles = {
  root: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #1a2a1a 100%)',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: '#ffffff',
    display: 'flex',
    flexDirection: 'column' as const,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 1.5rem',
    background: 'rgba(0,0,0,0.3)',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    flexWrap: 'wrap' as const,
    gap: '0.5rem',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
  },
  hexIcon: {
    fontSize: '1.6rem',
    lineHeight: 1,
  },
  appName: {
    fontSize: '1.2rem',
    fontWeight: 700,
    color: '#ffffff',
  },
  powered: {
    fontSize: '0.7rem',
    color: '#64748b',
    marginLeft: '0.25rem',
    display: 'inline-block' as const,
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  username: {
    fontSize: '0.875rem',
    color: '#94a3b8',
  },
  logoutBtn: {
    padding: '0.35rem 0.85rem',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: '6px',
    background: 'transparent',
    color: '#94a3b8',
    fontSize: '0.8rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'border-color 0.2s, color 0.2s',
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.6rem 1.5rem',
    background: 'rgba(239,68,68,0.1)',
    borderBottom: '1px solid rgba(239,68,68,0.2)',
    color: '#fca5a5',
    fontSize: '0.8rem',
  },
  errorDot: {
    fontSize: '0.6rem',
  },
  main: {
    flex: 1,
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '1.5rem',
    maxWidth: '960px',
    width: '100%',
    margin: '0 auto',
    boxSizing: 'border-box' as const,
  },
  uploadSection: {
    width: '100%',
  },
  listSection: {
    width: '100%',
  },
  listCard: {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '12px',
    padding: '1.5rem',
  },
  sectionTitle: {
    margin: '0 0 1rem 0',
    fontSize: '1rem',
    fontWeight: 600,
    color: '#ffffff',
  },
};
