export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { keywords, genre, length, password } = req.body;

  if (!process.env.SITE_PASSWORD || password !== process.env.SITE_PASSWORD) {
    return res.status(401).json({ error: '合言葉が違います' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'APIキーが設定されていません' });
  }

  const safeKeywords = String(keywords).slice(0, 100);
  const safeGenre = String(genre).slice(0, 50);
  const safeLength = String(length || '800〜1200文字程度').slice(0, 30);

  const prompt = `あなたはプロの小説家です。以下の条件で、読者の心に残る短編小説を1編執筆してください。

【条件】
・ジャンル：${safeGenre}
・必ず登場させるキーワード：${safeKeywords}
・文字数：${safeLength}
・構成：最初に魅力的なタイトルをつけ、改行して本文を始めてください。説明や前置きは一切不要です。`;

  const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
  const model = 'gemini-3.5-flash-lite';
  const endpoint = `https://${domain}/v1beta/models/${model}:generateContent?key=${apiKey}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.9 }
      })
    });

    const data = await response.json();
    const novel = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!novel) {
      const detail = data.error?.message || '小説の生成に失敗しました';
      return res.status(500).json({ error: detail });
    }

    res.status(200).json({ novel });
  } catch (error) {
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
}
