// File: app/page.tsx

import { supabase } from '@/lib/supabase';
import Chart from './Chart';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const { data } = await supabase
    .from('receipts')
    .select('*')
    .order('date', { ascending: false });

  const receipts = data ?? [];

  // 今月分を抽出
  const ym = new Date().toISOString().slice(0, 7);
  const thisMonth = receipts.filter((r) => r.date.startsWith(ym));
  const total = thisMonth.reduce((sum, r) => sum + r.amount, 0);

  // 区分別に集計
  const byCategory: Record<string, number> = {};
  for (const r of thisMonth) {
    byCategory[r.category] = (byCategory[r.category] ?? 0) + r.amount;
  }
  const chartData = Object.entries(byCategory).map(([name, value]) => ({
    name,
    value,
  }));

  return (
    <main style={{ padding: 20, maxWidth: 480, margin: '0 auto' }}>
      <h1>家計簿</h1>
      <p>
        <a href="/upload">＋ レシートを登録</a>
      </p>

      <h2>今月の合計: {total.toLocaleString()} 円</h2>
      <Chart data={chartData} />

      <h2>明細</h2>
      <ul>
        {receipts.map((r) => (
          <li key={r.id}>
            {r.date} / {r.store} / {r.amount.toLocaleString()}円 / {r.category}
          </li>
        ))}
      </ul>
    </main>
  );
}