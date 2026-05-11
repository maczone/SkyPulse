'use client';

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Log the error on every render (this component only renders client-side)
  console.error('[GlobalError]', error);

  const errorInfo = [
    'Message: ' + error.message,
    'Digest: ' + (error.digest || 'none'),
    'Stack: ' + (error.stack || 'none'),
  ].join('\n');

  return (
    <html lang="zh-CN">
      <body style={{
        fontFamily: 'system-ui, -apple-system, sans-serif',
        margin: 0,
        padding: '40px 20px',
        background: '#0f172a',
        color: '#e2e8f0',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{ maxWidth: 600, width: '100%' }}>
          <h1 style={{ fontSize: 20, marginBottom: 16, color: '#f87171' }}>
            Application Error
          </h1>
          <p style={{ fontSize: 14, color: '#94a3b8', marginBottom: 20 }}>
            A client-side exception has occurred. Error details:
          </p>
          <pre style={{
            background: '#1e293b',
            padding: 16,
            borderRadius: 8,
            fontSize: 12,
            overflow: 'auto',
            maxHeight: 300,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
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
      </body>
    </html>
  );
}
