import { useEffect, useState } from 'react';
import CategoryStats from './Categorystats';
import TimeComparison from './Timecomparison';
import './WeeklyReview.css';

const PERIODS = { day: '일간', week: '주간', month: '월간' };
const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];
const AI_REVIEW_CACHE_KEY = 'ybe-period-ai-reviews';

function loadAiReviews() {
  try {
    const entries = JSON.parse(localStorage.getItem(AI_REVIEW_CACHE_KEY));
    return Array.isArray(entries) ? new Map(entries) : new Map();
  } catch {
    return new Map();
  }
}

function AiReview({ signature, payload }) {
  const [line, setLine] = useState(() => loadAiReviews().get(signature) ?? null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (line) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch('/api/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
        });
        const data = await response.json();
        const nextLine = typeof data.lines?.[0] === 'string' ? data.lines[0].trim() : '';
        if (!response.ok || !nextLine) throw new Error('Review unavailable');
        if (controller.signal.aborted) return;

        setLine(nextLine);
        const cache = loadAiReviews();
        cache.set(signature, nextLine);
        try {
          localStorage.setItem(AI_REVIEW_CACHE_KEY, JSON.stringify([...cache].slice(-12)));
        } catch {
          // The summary is still visible in this session.
        }
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      }
    }, 500);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [line, payload, signature]);

  return (
    <div className="review-ai">
      <strong>AI 한 줄 회고</strong>
      <p role="status">{line ?? (unavailable ? '지금은 AI 회고를 불러올 수 없어요.' : '기록을 살펴보고 있어요…')}</p>
    </div>
  );
}
const shortDate = new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric' });
const monthDate = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long' });

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function getRange(date, period, offset = 0) {
  if (period === 'month') {
    return [
      new Date(date.getFullYear(), date.getMonth() + offset, 1),
      new Date(date.getFullYear(), date.getMonth() + offset + 1, 1),
    ];
  }

  if (period === 'week') {
    const weekday = (date.getDay() + 6) % 7;
    const start = addDays(date, offset * 7 - weekday);
    return [start, addDays(start, 7)];
  }

  const start = addDays(date, offset);
  return [start, addDays(start, 1)];
}

function hasActualTime(todo) {
  return todo.completed && todo.actualTime != null && String(todo.actualTime).trim() !== ''
    && Number.isFinite(Number(todo.actualTime)) && Number(todo.actualTime) >= 0;
}

function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? `${hours}시간 ${remainder}분` : `${minutes}분`;
}

function WeeklyReview({ todos, categories }) {
  const [period, setPeriod] = useState('week');
  const [offset, setOffset] = useState(0);
  const [start, end] = getRange(new Date(), period, offset);
  const lastDay = addDays(end, -1);
  const dateLabel = period === 'month'
    ? monthDate.format(start)
    : period === 'day'
      ? `${start.getFullYear()}년 ${shortDate.format(start)}`
      : `${start.getFullYear()}년 ${shortDate.format(start)} – ${shortDate.format(lastDay)}`;

  const tracked = todos.filter(hasActualTime);
  const completed = tracked.filter((todo) => {
    if (!todo.completedAt) return false;
    const date = new Date(todo.completedAt);
    return date >= start && date < end;
  });
  const undatedCount = tracked.filter((todo) => !todo.completedAt || Number.isNaN(new Date(todo.completedAt).getTime())).length;
  const total = completed.reduce((sum, todo) => sum + Number(todo.actualTime), 0);
  const comparable = completed.filter((todo) => Number.isFinite(Number(todo.estimatedTime)) && Number(todo.estimatedTime) > 0);
  const difference = comparable.reduce((sum, todo) => sum + Number(todo.actualTime) - Number(todo.estimatedTime), 0);

  const categoryTotals = new Map();
  for (const todo of completed) {
    const category = todo.category || '기타';
    categoryTotals.set(category, (categoryTotals.get(category) ?? 0) + Number(todo.actualTime));
  }
  const topCategory = [...categoryTotals].sort((first, second) => second[1] - first[1])[0];
  const aiCategory = topCategory && categories.includes(topCategory[0])
    ? { name: topCategory[0], actual: topCategory[1] }
    : null;
  const aiPayload = JSON.stringify({
    period,
    totalActual: total,
    completedCount: completed.length,
    difference: comparable.length ? difference : null,
    topCategory: aiCategory,
  });
  const reviewSignature = `${start.toISOString()}:${aiPayload}`;

  const bucketCount = period === 'week' ? 7 : Math.ceil(lastDay.getDate() / 7);
  const buckets = Array.from({ length: period === 'day' ? 0 : bucketCount }, (_, index) => ({
    label: period === 'week'
      ? WEEKDAYS[index]
      : `${index * 7 + 1}–${Math.min((index + 1) * 7, lastDay.getDate())}일`,
    minutes: 0,
  }));
  if (buckets.length) {
    for (const todo of completed) {
      const date = new Date(todo.completedAt);
      const index = period === 'week' ? (date.getDay() + 6) % 7 : Math.floor((date.getDate() - 1) / 7);
      buckets[index].minutes += Number(todo.actualTime);
    }
  }
  const maxMinutes = Math.max(1, ...buckets.map((bucket) => bucket.minutes));

  return (
    <section className="analysis-section" aria-labelledby="analysis-heading">
      <div className="analysis-heading">
        <h2 id="analysis-heading">시간 분석</h2>
        <div className="analysis-controls">
          <div className="analysis-periods" role="group" aria-label="분석 기간 단위">
            {Object.entries(PERIODS).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={period === value}
                onClick={() => {
                  setPeriod(value);
                  setOffset(0);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="analysis-date">
            <button type="button" aria-label="이전 기간" onClick={() => setOffset(offset - 1)}>‹</button>
            <span aria-live="polite">{dateLabel}</span>
            <button type="button" aria-label="다음 기간" disabled={offset === 0} onClick={() => setOffset(offset + 1)}>›</button>
          </div>
        </div>
      </div>

      <CategoryStats todos={completed} categories={categories} />
      <TimeComparison key={`${period}:${offset}`} todos={completed} />

      <section className="dashboard-card weekly-card">
        <div className="card-heading">
          <h2>{PERIODS[period]} 회고</h2>
          {completed.length > 0 && <span className="review-count">완료 {completed.length}개</span>}
        </div>

        {completed.length === 0 ? (
          <p className="review-empty">이 기간에 실제 시간이 기록된 완료 할 일이 없어요.</p>
        ) : (
          <div className={`review-body${buckets.length ? ' with-chart' : ''}`}>
            <div className="review-summary">
              <strong className="review-total">{formatMinutes(total)}</strong>
              <p>
                {topCategory && topCategory[1] > 0
                  ? <>가장 많은 시간을 쓴 카테고리는 <b>{topCategory[0]}</b>예요. 총 {formatMinutes(topCategory[1])}을 기록했어요.</>
                  : '완료한 할 일의 실제 시간이 모두 0분으로 기록됐어요.'}
              </p>
              {comparable.length > 0 && (
                <p>
                  {comparable.length < completed.length && '예상 시간이 있는 기록 기준으로, ' }
                  {difference === 0
                    ? '예상 시간 합계와 실제 시간 합계가 같아요.'
                    : <>계획보다 <b className={difference > 0 ? 'over' : 'under'}>{formatMinutes(Math.abs(difference))}</b> {difference > 0 ? '더 걸렸어요.' : '빨리 끝났어요.'}</>}
                </p>
              )}
            </div>

            {buckets.length > 0 && (
              <ul className="review-bars" aria-label={period === 'week' ? '요일별 실제 소요 시간' : '월간 구간별 실제 소요 시간'}>
                {buckets.map(({ label, minutes }) => (
                  <li className="review-bar" key={label} aria-label={`${label} ${minutes}분`}>
                    <span>{minutes > 0 ? `${minutes}분` : ''}</span>
                    <span className="review-bar-track" aria-hidden="true">
                      <span style={{ height: `${(minutes / maxMinutes) * 100}%` }} />
                    </span>
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {completed.length > 0 && <AiReview key={reviewSignature} signature={reviewSignature} payload={aiPayload} />}
        {undatedCount > 0 && <p className="review-note">완료 날짜가 없는 기록 {undatedCount}개는 기간별 집계에서 제외했어요.</p>}
      </section>
    </section>
  );
}

export default WeeklyReview;
