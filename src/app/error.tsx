'use client';

import React from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  console.error('[ErrorBoundary]', error);

  const errorInfo = [
    'Message: ' + error.message,
    'Digest: ' + (error.digest || 'none'),
    'Stack: ' + (error.stack || 'none'),
  ].join('\n');

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      padding: 40,
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      <h2 style={{ fontSize: 18, marginBottom: 12, color: '#ef4444' }}>
        Something went wrong
      </h2>
      <pre style={{
        background: '#1e293b',
        padding: 16,
        borderRadius: 8,
        fontSize: 11,
        overflow: 'auto',
        maxHeight: 300,
        maxWidth: 600,
        width: '100%',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        color: '#e2e8f0',
      }}>
        {errorInfo}
      </pre>
      <button
        onClick={reset}
        style={{
          marginTop: 16,
          padding: '8px 20px',
          background: '#3b82f6',
          color: '#fff',
          border: 'none',
          borderRadius: 6,
          cursor: 'pointer',
          fontSize: 14,
        }}
      >
        Try Again
      </button>
    </div>
  );
}
