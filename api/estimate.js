import { setTimeout as delay } from 'node:timers/promises';
import { categoryColors } from '../src/categoryColors.js';

const CATEGORIES = [...categoryColors.keys()];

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
  const signal = AbortSignal.timeout(15000);
  try {
    const request = () => fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{
            parts: [{
            text: `할 일의 예상 소요 시간을 1~999분 사이의 정수로 추정하고,
            이유를 짧은 한국어 문장으로 작성해줘.

            카테고리는 다음 중 하나를 골라줘.
            - 과제: 제출해야 하는 작업
            - 공부: 개인 학습이나 시험 준비
            - 운동: 신체 활동
            - 기타: 청소, 정리, 건강, 장보기 등 위 분류에 해당하지 않는 일

            기타라면 subcategories에 건강, 장보기, 금융 같은 짧은 소분류 후보를 작성해줘.
            목적이 분명하면 하나만, 서로 다른 후보가 모두 자연스러우면 최대 세 개까지 추천해줘.
            의미가 같은 후보를 반복하지 말고, 다른 카테고리라면 빈 배열을 반환해줘.

            할 일: ${task.trim()}`,        
              }],
          }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: {
              type: 'object',
              properties: {
                estimatedTime: { type: 'integer', minimum: 1, maximum: 999 },
                reason: { type: 'string' },
                category: { type: 'string', enum: CATEGORIES },
                subcategories: { type: 'array', items: { type: 'string' }, maxItems: 3 },
              },
              required: ['estimatedTime', 'reason', 'category', 'subcategories'],
            },
          },
        }),
      },
    );

    let response = await request();
    if (response.status === 503) {
      await response.body?.cancel();
      await delay(1000, undefined, { signal });
      response = await request();
    }

    if (response.status === 503) {
      return res.status(503).json({
        error: 'AI 추천을 잠시 사용할 수 없어요. 다시 시도하거나 시간을 직접 입력해 주세요.',
        status: 503,
      });
    }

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

    const category = CATEGORIES.includes(result.category) ? result.category : '기타';
    const candidates = Array.isArray(result.subcategories) ? result.subcategories : [result.subcategory];
    const subcategories = category === '기타'
      ? [...new Set(candidates
        .filter((value) => typeof value === 'string')
        .map((value) => value.trim().slice(0, 20))
        .filter(Boolean))].slice(0, 3)
      : [];

    return res.status(200).json({
      estimatedTime, reason: reason.trim(), category, subcategories, subcategory: subcategories[0] ?? '',
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || signal.aborted) {
      return res.status(504).json({ error: 'Gemini 응답 시간이 초과되었습니다.' });
    }
    return res.status(502).json({ error: 'Gemini API에 연결하지 못했습니다.' });
  }
}
