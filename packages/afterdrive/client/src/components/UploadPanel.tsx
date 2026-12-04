import { useState, useRef } from 'react';
import { uploadFile } from '../services/api';

interface UploadPanelProps {
  onUploadSuccess: () => void;
}

export default function UploadPanel({ onUploadSuccess }: UploadPanelProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    setError('');
    setSuccess('');
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setError('');
    setSuccess('');

    try {
      await uploadFile(selectedFile);
      setSuccess('File uploaded successfully');
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = '';
      onUploadSuccess();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={styles.card}>
      <h2 style={styles.title}>Upload File</h2>

      <label style={styles.fileLabel}>
        <span style={styles.fileLabelText}>
          {selectedFile ? selectedFile.name : 'Choose a file…'}
        </span>
        <input
          ref={inputRef}
          type="file"
          style={styles.fileInput}
          onChange={handleFileChange}
          disabled={uploading}
        />
      </label>

      {error && <div style={styles.errorBox}>{error}</div>}
      {success && <div style={styles.successBox}>{success}</div>}

      <button
        onClick={handleUpload}
        disabled={!selectedFile || uploading}
        style={{
          ...styles.button,
          ...(!selectedFile || uploading ? styles.buttonDisabled : {}),
        }}
      >
        {uploading ? 'Uploading…' : 'Upload'}
      </button>
    </div>
  );
}

const styles = {
  card: {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '12px',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '1rem',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  title: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: 600,
    color: '#ffffff',
  },
  fileLabel: {
    display: 'block',
    padding: '0.75rem 1rem',
    border: '1px dashed rgba(255,255,255,0.2)',
    borderRadius: '8px',
    background: 'rgba(255,255,255,0.03)',
    cursor: 'pointer',
    overflow: 'hidden',
    position: 'relative' as const,
  },
  fileLabelText: {
    color: '#94a3b8',
    fontSize: '0.875rem',
    display: 'block',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  fileInput: {
    position: 'absolute' as const,
    inset: 0,
    opacity: 0,
    width: '100%',
    height: '100%',
    cursor: 'pointer',
  },
  button: {
    padding: '0.75rem',
    border: 'none',
    borderRadius: '8px',
    background: 'linear-gradient(135deg, #0d9488 0%, #0891b2 100%)',
    color: '#ffffff',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  buttonDisabled: {
    opacity: 0.4,
    cursor: 'not-allowed' as const,
  },
  errorBox: {
    padding: '0.65rem 0.9rem',
    borderRadius: '8px',
    background: 'rgba(239,68,68,0.1)',
    border: '1px solid rgba(239,68,68,0.2)',
    color: '#fca5a5',
    fontSize: '0.8rem',
  },
  successBox: {
    padding: '0.65rem 0.9rem',
    borderRadius: '8px',
    background: 'rgba(20,184,166,0.1)',
    border: '1px solid rgba(13,148,136,0.3)',
    color: '#5eead4',
    fontSize: '0.8rem',
  },
};
