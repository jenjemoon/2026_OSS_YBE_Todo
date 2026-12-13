const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

export function buildReviewBuckets(completed, period, lastDate, categories) {
  if (period === 'day') return [];

  const weekly = period === 'week';
  const count = weekly ? WEEKDAYS.length : Math.ceil(lastDate / 7);
  const buckets = Array.from({ length: count }, (_, index) => ({
    label: weekly ? WEEKDAYS[index] : `${index * 7 + 1}–${Math.min((index + 1) * 7, lastDate)}일`,
    minutes: 0,
    categoryMinutes: new Map(categories.map((category) => [category, 0])),
  }));

  for (const todo of completed) {
    const date = new Date(todo.completedAt);
    const index = weekly ? (date.getDay() + 6) % 7 : Math.floor((date.getDate() - 1) / 7);
    const bucket = buckets[index];
    const category = bucket.categoryMinutes.has(todo.category) ? todo.category : '기타';
    const minutes = Number(todo.actualTime);
    bucket.minutes += minutes;
    bucket.categoryMinutes.set(category, (bucket.categoryMinutes.get(category) ?? 0) + minutes);
  }
  return buckets;
}
