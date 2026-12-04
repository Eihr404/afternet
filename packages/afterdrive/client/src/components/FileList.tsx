import { FileMetadata } from '../services/api';

interface FileListProps {
  files: FileMetadata[];
  loading: boolean;
  onDownload: (file: FileMetadata) => void;
  downloadingId: number | null;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  if (bytes >= 1_024) return `${(bytes / 1_024).toFixed(0)} KB`;
  return `${bytes} B`;
}

function formatDate(ts: number): string {
  return new Date(ts * 1000).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function FileList({ files, loading, onDownload, downloadingId }: FileListProps) {
  if (loading) {
    return (
      <div style={styles.centered}>
        <span style={styles.muted}>Loading files...</span>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div style={styles.centered}>
        <span style={styles.muted}>No files uploaded yet.</span>
      </div>
    );
  }

  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <thead>
          <tr>
            {(['Name', 'Uploaded by', 'Size', 'Date', 'Download'] as const).map((h) => (
              <th key={h} style={styles.th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {files.map((file) => (
            <tr key={file.id} style={styles.row}>
              <td style={styles.td}>{file.original_name}</td>
              <td style={{ ...styles.td, ...styles.muted }}>{file.uploader}</td>
              <td style={{ ...styles.td, ...styles.muted }}>{formatBytes(file.size)}</td>
              <td style={{ ...styles.td, ...styles.muted }}>{formatDate(file.created_at)}</td>
              <td style={styles.tdAction}>
                <button
                  onClick={() => onDownload(file)}
                  disabled={downloadingId === file.id}
                  style={{
                    ...styles.downloadBtn,
                    ...(downloadingId === file.id ? styles.downloadBtnDisabled : {}),
                  }}
                >
                  {downloadingId === file.id ? '...' : 'Download'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles = {
  wrapper: {
    overflowX: 'auto' as const,
    width: '100%',
  },
  centered: {
    display: 'flex',
    justifyContent: 'center',
    padding: '2rem',
  },
  muted: {
    color: '#94a3b8',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    fontSize: '0.875rem',
    color: '#ffffff',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    minWidth: '520px',
  },
  th: {
    padding: '0.75rem 1rem',
    textAlign: 'left' as const,
    color: '#94a3b8',
    fontWeight: 600,
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    whiteSpace: 'nowrap' as const,
  },
  row: {
    borderBottom: '1px solid rgba(255,255,255,0.05)',
  },
  td: {
    padding: '0.75rem 1rem',
    whiteSpace: 'nowrap' as const,
    maxWidth: '220px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  tdAction: {
    padding: '0.5rem 1rem',
    whiteSpace: 'nowrap' as const,
  },
  downloadBtn: {
    padding: '0.4rem 0.9rem',
    border: '1px solid rgba(13,148,136,0.6)',
    borderRadius: '6px',
    background: 'rgba(13,148,136,0.1)',
    color: '#5eead4',
    fontSize: '0.8rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  downloadBtnDisabled: {
    opacity: 0.4,
    cursor: 'not-allowed' as const,
  },
};
