export const MAX_ESTIMATED_MINUTES = 999;
export const HISTORY_ONLY_COUNT = 3;
const HISTORY_LIMIT = 5;
const MS_PER_MINUTE = 60_000;

export function normalizeTaskTitle(title) {
  return typeof title === 'string' ? title.trim().replace(/\s+/gu, ' ') : '';
}

export function isMeasuredDuration(value) {
  return Number.isSafeInteger(value) && value > 0;
}

export function getElapsedMs(timer, now) {
  if (!timer) return 0;
  const accumulated = isMeasuredDuration(timer.accumulatedMs) ? timer.accumulatedMs : 0;
  if (!isMeasuredDuration(timer.startedAt)) return accumulated;
  const elapsed = accumulated + Math.max(0, now - timer.startedAt);
  return isMeasuredDuration(elapsed) ? elapsed : accumulated;
}

export function getTaskHistory(todos, title, excludedId) {
  const key = normalizeTaskTitle(title);
  if (!key) return { count: 0 };

  const matches = todos
    .filter((todo) => todo?.completed === true && todo.id != null
      && todo.id !== excludedId && normalizeTaskTitle(todo.text) === key
      && isMeasuredDuration(todo.actualElapsedMs)
      && typeof todo.completedAt === 'string'
      && Number.isFinite(Date.parse(todo.completedAt)))
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  const seen = new Set();
  const recent = [];
  for (const todo of matches) {
    if (seen.has(todo.id)) continue;
    seen.add(todo.id);
    recent.push(todo);
    if (recent.length === HISTORY_LIMIT) break;
  }
  const count = recent.length;
  if (!count) return { count };

  const weightedMinutes = recent.reduce(
    (sum, todo, index) => sum + todo.actualElapsedMs / MS_PER_MINUTE * (count - index), 0
  ) / (count * (count + 1) / 2);
  const { category, subcategory } = recent[0];
  return { count, weightedMinutes, category, subcategory };
}

export function completeMeasuredTask(todo, actualTime, elapsedMs, completedAt) {
  if (todo.completed) return todo;
  return {
    ...todo, completed: true, actualTime, elapsedMs: 0, completedAt,
    actualElapsedMs: isMeasuredDuration(elapsedMs) ? elapsedMs : null,
  };
}

export function reopenMeasuredTask(todo) {
  if (!todo.completed) return todo;
  return {
    ...todo, completed: false, actualTime: null, completedAt: null, actualElapsedMs: null,
    elapsedMs: isMeasuredDuration(todo.actualElapsedMs) ? todo.actualElapsedMs : 0,
  };
}

export function resolveTimeEstimate(history, gemini) {
  const { count, weightedMinutes, category, subcategory } = history;
  const geminiValid = Number.isInteger(gemini?.estimatedTime) && gemini.estimatedTime >= 1
    && gemini.estimatedTime <= MAX_ESTIMATED_MINUTES;
  if (!count && !geminiValid) return null;

  let minutes = weightedMinutes;
  let reason = '최근 수행 기록에 더 높은 가중치를 적용했어요.';
  let source = '수행 이력';
  if (count >= HISTORY_ONLY_COUNT || !geminiValid) {
    if (count < HISTORY_ONLY_COUNT) {
      reason = 'Gemini 추천을 가져오지 못해 측정된 수행 기록으로 예상했어요.';
    }
    gemini = { category, subcategory };
  } else if (count) {
    const historyWeight = count / HISTORY_ONLY_COUNT;
    minutes = weightedMinutes * historyWeight + gemini.estimatedTime * (1 - historyWeight);
    reason = 'Gemini 예상 시간과 최근 수행 기록의 가중 평균을 결합했어요.';
    source = 'Gemini + 수행 이력';
  } else {
    minutes = gemini.estimatedTime;
    reason = typeof gemini.reason === 'string' && gemini.reason.trim()
      ? gemini.reason.trim()
      : 'Gemini가 할 일 제목을 바탕으로 예상했어요.';
    source = 'Gemini';
  }

  return {
    ...gemini, reason, source, count,
    estimatedTime: Math.min(MAX_ESTIMATED_MINUTES, Math.max(1, Math.round(minutes))),
  };
}
