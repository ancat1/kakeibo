// File: app/api/analyze/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

const CATEGORIES = ['食費', '日用品', '交通費', '外食', '娯楽', 'その他'];

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get('file') as File;

  if (!file) {
    return NextResponse.json({ error: '画像がありません' }, { status: 400 });
  }

  // 画像をbase64に変換
  const bytes = await file.arrayBuffer();
  const base64 = Buffer.from(bytes).toString('base64');
  let mime = file.type;
  if (mime === 'image/jpg') mime = 'image/jpeg';

  // Claudeに解析を依頼
  const prompt =
    'これはレシート画像です。以下のJSON形式だけを返してください。説明文は不要です。\n' +
    '{"date":"YYYY-MM-DD","store":"店名","amount":合計金額の数値,"category":"区分"}\n' +
    '区分は次から最も近いものを1つ選ぶ: ' + CATEGORIES.join('、') + '。\n' +
    '日付が読めない場合は今日の日付にする。';

  const aiRes = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mime, data: base64 },
            },
            { type: 'text', text: prompt },
          ],
        },
      ],
    }),
  });

  const aiJson = await aiRes.json();
  const text = aiJson.content[0].text;
  const data = JSON.parse(text.match(/\{[\s\S]*\}/)[0]);

  const category = CATEGORIES.includes(data.category) ? data.category : 'その他';

  // 画像をStorageに保存
  const fileName = `${Date.now()}_${file.name}`;
  await supabase.storage
    .from('receipts')
    .upload(fileName, file, { contentType: mime });

  // 明細をDBに保存
  const { error } = await supabase.from('receipts').insert({
    date: data.date,
    store: data.store,
    amount: Number(data.amount),
    category,
    image_path: fileName,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    date: data.date,
    store: data.store,
    amount: Number(data.amount),
    category,
  });
}