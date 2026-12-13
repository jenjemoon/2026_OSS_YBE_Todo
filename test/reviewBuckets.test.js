import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReviewBuckets } from '../src/reviewBuckets.js';

const categories = ['과제', '공부', '운동', '기타'];
const task = (day, category, actualTime) => ({
  completedAt: new Date(2026, 11, day, 12).toISOString(), category, actualTime,
});

test('주간 막대는 월요일부터 집계하고 미분류 시간을 기타에 포함한다', () => {
  const buckets = buildReviewBuckets([
    task(7, '과제', 30), task(7, '공부', '20'), task(7, '이전 분류', 10), task(13, '운동', 45),
  ], 'week', 13, categories);
  assert.equal(buckets.length, 7);
  assert.equal(buckets[0].minutes, 60);
  assert.deepEqual([...buckets[0].categoryMinutes], [['과제', 30], ['공부', 20], ['운동', 0], ['기타', 10]]);
  assert.equal(buckets[1].minutes, 0);
  assert.equal(buckets[6].categoryMinutes.get('운동'), 45);
});

test('월간 막대는 7일 단위로 나누고 마지막 구간은 말일에 맞춘다', () => {
  const todos = [task(7, '과제', 15), task(8, '공부', 25), task(31, '기타', 5)];
  const buckets = buildReviewBuckets(todos, 'month', 31, categories);
  assert.deepEqual(buckets.map(({ minutes }) => minutes), [15, 25, 0, 0, 5]);
  assert.equal(buckets[4].label, '29–31일');
  assert.deepEqual(buildReviewBuckets(todos, 'day', 31, categories), []);
});
