import { setTimeout as delay } from 'node:timers/promises';
import { categoryColors } from '../src/categoryColors.js';

// 20261213 주간 한 줄 회고 API -경빈
// 숫자는 앱에서 계산해서 받고, Gemini는 문장만 씀

const CATEGORIES = [...categoryColors.keys()];
const isMinutes = (value) => Number.isFinite(value) && value >= 0 && value <= 100000;
const isPercent = (value) => Number.isFinite(value) && Math.abs(value) <= 100000;
const PERIOD_LABELS = new Map([['day', '일간'], ['week', '주간'], ['month', '월간']]);

function cleanPeriodSummary(body) {
  const { period, totalActual, completedCount, difference, topCategory } = body;
  if (!PERIOD_LABELS.has(period) || !isMinutes(totalActual)) return null;
  if (!Number.isSafeInteger(completedCount) || completedCount < 1) return null;
  if (difference !== null && (!Number.isFinite(difference) || Math.abs(difference) > 100000)) return null;
  if (topCategory !== null &&
      (!CATEGORIES.includes(topCategory?.name) || !isMinutes(topCategory.actual))) return null;

  return {
    기간: PERIOD_LABELS.get(period),
    완료_개수: completedCount,
    총_실제_분: totalActual,
    계획_대비_차이_분: difference,
    가장_많이_쓴_카테고리: topCategory && { 이름: topCategory.name, 실제_분: topCategory.actual },
  };
}

// 받은 값 검사: 형식이 다르면 null
function cleanSummary(body) {
  const { days, totalActual, overallPercent, categories, items } = body ?? {};
  if (!Array.isArray(days) || days.length !== 7 || !days.every(isMinutes)) return null;
  if (!isMinutes(totalActual) || !isPercent(overallPercent)) return null;
  if (!Array.isArray(categories) || categories.length > CATEGORIES.length) return null;
  if (!Array.isArray(items) || items.length > 5) return null;

  const validCategories = categories.every((item) =>
    CATEGORIES.includes(item?.name) && Number.isInteger(item.count) && item.count > 0 &&
    isMinutes(item.estimated) && isMinutes(item.actual) && isPercent(item.percent));
  const validItems = items.every((item) =>
    typeof item?.text === 'string' && item.text.trim() && item.text.length <= 60 &&
    CATEGORIES.includes(item.category) && isMinutes(item.estimatedTime) && isMinutes(item.actualTime));
  if (!validCategories || !validItems) return null;

  return {
    요일별_실제_분: Object.fromEntries(['월', '화', '수', '목', '금', '토', '일'].map((day, index) => [day, days[index]])),
    총_실제_분: totalActual,
    계획_대비_퍼센트: overallPercent,
    카테고리: categories.map(({ name, count, estimated, actual, percent }) =>
      ({ 이름: name, 개수: count, 예상_분: estimated, 실제_분: actual, 계획_대비_퍼센트: percent })),
    많이_늘어난_할일: items.map(({ text, category, estimatedTime, actualTime }) =>
      ({ 제목: text.trim(), 카테고리: category, 예상_분: estimatedTime, 실제_분: actualTime })),
  };
}

export default async function handler(req, res, env = process.env) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const isPeriodReview = req.body?.period !== undefined;
  const summary = isPeriodReview ? cleanPeriodSummary(req.body) : cleanSummary(req.body);
  if (!summary) {
    return res.status(400).json({ error: '회고에 쓸 기록 형식이 올바르지 않아요.' });
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(500).json({ error: '서버에 GEMINI_API_KEY가 설정되지 않았습니다.' });
  }

  const model = env.GEMINI_MODEL?.trim() || 'gemini-3.1-flash-lite';
  const signal = AbortSignal.timeout(15000);
  const lineCount = isPeriodReview ? 1 : 3;
  const prompt = isPeriodReview
    ? '선택한 기간의 할 일 집계야. 가장 눈에 띄는 기록이나 다음에 적용할 조정 한 가지를 한국어 해요체 한 문장으로 써줘. 60자 이내로 쓰고, 데이터로 확인할 수 없는 습관이나 원인을 단정하지 마.'
    : `아래는 한 사람의 이번 주 할 일 기록이야. 계획 시간과 실제 시간을 비교해 한국어 해요체 회고 문장 3개를 써줘. 각 문장은 45자 이내로 짧게. 첫 문장은 전체 계획 대비 결과, 둘째는 눈에 띄는 카테고리나 할 일, 셋째는 다음 주에 해볼 제안으로 써줘.`;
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
              text: `${prompt}

            규칙:
            - 아래 데이터에 있는 숫자만 쓰고, 새 숫자를 만들지 마.
            - 비난하지 말고 담담하고 다정하게.
            - 문장 앞에 번호나 기호를 붙이지 마.

            데이터: ${JSON.stringify(summary)}`,
            }],
          }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: {
              type: 'object',
              properties: {
                lines: { type: 'array', items: { type: 'string' }, minItems: lineCount, maxItems: lineCount },
              },
              required: ['lines'],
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
      return res.status(503).json({ error: 'AI 회고를 잠시 사용할 수 없어요. 조금 뒤 다시 시도해 주세요.' });
    }
    if (!response.ok) {
      return res.status(502).json({ error: 'Gemini API 요청에 실패했습니다.', status: response.status });
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text ?? '')
      .join('');

    let result;
    try {
      result = JSON.parse(text);
    } catch {
      return res.status(502).json({ error: 'Gemini 응답을 읽을 수 없습니다.' });
    }

    const lines = Array.isArray(result?.lines)
      ? [...new Set(result.lines
        .filter((line) => typeof line === 'string')
        .map((line) => line.trim().slice(0, 80))
        .filter(Boolean))].slice(0, lineCount)
      : [];
    if (lines.length === 0) {
      return res.status(502).json({ error: 'Gemini 회고가 비어 있어요.' });
    }

    return res.status(200).json({ lines });
  } catch (error) {
    if (error.name === 'TimeoutError' || signal.aborted) {
      return res.status(504).json({ error: 'Gemini 응답 시간이 초과되었습니다.' });
    }
    return res.status(502).json({ error: 'Gemini API에 연결하지 못했습니다.' });
  }
}