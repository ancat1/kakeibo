// File: app/upload/page.tsx

'use client';

import { useState } from 'react';

export default function UploadPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>('');

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setResult('');

    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/analyze', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();

    setLoading(false);
    if (data.error) {
      setResult('エラー: ' + data.error);
    } else {
      setResult(
        `登録しました\n${data.date} / ${data.store} / ${data.amount}円 / ${data.category}`
      );
    }
  }

  return (
    <main style={{ padding: 20, maxWidth: 480, margin: '0 auto' }}>
      <h1>レシート登録</h1>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleUpload}
        disabled={loading}
      />
      {loading && <p>読み取り中...</p>}
      {result && <pre style={{ whiteSpace: 'pre-wrap' }}>{result}</pre>}
      <p style={{ marginTop: 20 }}>
        <a href="/">← 集計を見る</a>
      </p>
    </main>
  );
}