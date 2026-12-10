export default async function handler(req, res, env = process.env) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { task } = req.body ?? {};
  if (typeof task !== 'string' || !task.trim() || task.length > 500) {
    return res.status(400).json({ error: '할 일을 1~500자로 입력해주세요.' });
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(500).json({ error: '서버에 GEMINI_API_KEY가 설정되지 않았습니다.' });
  }

  const model = env.GEMINI_MODEL?.trim() || 'gemini-3.1-flash-lite';
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `다음 할 일의 예상 소요 시간을 1~999분 사이의 정수로 추정하고, 이유를 짧은 한국어 문장으로 작성해줘.\n할 일: ${task.trim()}`,
            }],
          }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: {
              type: 'object',
              properties: {
                estimatedTime: { type: 'integer', minimum: 1, maximum: 999 },
                reason: { type: 'string' },
              },
              required: ['estimatedTime', 'reason'],
            },
          },
        }),
      },
    );

    if (!response.ok) {
      return res.status(502).json({ error: 'Gemini API 요청에 실패했습니다.', status: response.status });
    }

    const data = await response.json();
    const estimate = data.candidates?.[0]?.content?.parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text ?? '')
      .join('');

    let result;
    try {
      result = JSON.parse(estimate);
    } catch {
      return res.status(502).json({ error: 'Gemini 응답을 읽을 수 없습니다.' });
    }

    const { estimatedTime, reason } = result ?? {};
    if (!Number.isInteger(estimatedTime) || estimatedTime < 1 || estimatedTime > 999 ||
        typeof reason !== 'string' || !reason.trim()) {
      return res.status(502).json({ error: 'Gemini의 예상 시간 또는 이유가 올바르지 않습니다.' });
    }

    return res.status(200).json({ estimatedTime, reason: reason.trim() });
  } catch (error) {
    if (error.name === 'TimeoutError') {
      return res.status(504).json({ error: 'Gemini 응답 시간이 초과되었습니다.' });
    }
    return res.status(502).json({ error: 'Gemini API에 연결하지 못했습니다.' });
  }
}
