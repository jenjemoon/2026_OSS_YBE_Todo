import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  completeMeasuredTask, getElapsedMs, getTaskHistory, normalizeTaskTitle,
  reopenMeasuredTask, resolveTimeEstimate,
} from '../src/timeEstimate.js';

function record(id, day, minutes, overrides = {}) {
  return {
    id, text: 'React 과제', completed: true,
    completedAt: `2026-12-0${day}T01:00:00.000Z`,
    actualElapsedMs: minutes * 60_000, ...overrides,
  };
}

test('제목의 공백 차이를 무시하고 최신 5건의 가중 평균을 사용한다', () => {
  const todos = [1, 2, 3, 4, 5, 6].map((day) => record(day, day, day * 10));
  assert.equal(normalizeTaskTitle(' React \t 과제\n'), 'React 과제');
  const history = getTaskHistory(todos, '  React \t 과제 ');
  assert.equal(history.count, 5);
  assert.equal(history.weightedMinutes, (60 * 5 + 50 * 4 + 40 * 3 + 30 * 2 + 20) / 15);
  assert.equal(resolveTimeEstimate(history).estimatedTime, 47);
});

test('잘못된 기록과 중복 ID, 편집 중인 할 일, 기존 수동 기록을 제외한다', () => {
  const todos = [
    record('valid', 2, 45), record('valid', 1, 30),
    record('editing', 3, 50), record('unfinished', 3, 50, { completed: false }),
    record('bad-date', 3, 50, { completedAt: 'invalid' }),
    record('bad-ms', 3, 50, { actualElapsedMs: '3000000' }),
    record('negative', 3, -50), record('legacy', 3, 0, { actualTime: 60 }),
    record('other', 3, 50, { text: '다른 과제' }),
  ];
  const history = getTaskHistory(todos, 'React 과제', 'editing');
  assert.equal(history.count, 1);
  assert.equal(history.weightedMinutes, 45);
  assert.equal(getTaskHistory(todos, '  ').count, 0);
});

test('기록 수에 따른 Gemini, 혼합, 이력 예측과 API 실패 대체 경로를 선택한다', () => {
  const gemini = { estimatedTime: 30, reason: '제목 기반', category: '공부' };
  const sparse = { count: 1, weightedMinutes: 60, category: '기타', subcategory: '일상' };
  assert.equal(resolveTimeEstimate({ count: 0 }, gemini).source, 'Gemini');
  assert.equal(typeof resolveTimeEstimate({ count: 0 }, { ...gemini, reason: {} }).reason, 'string');
  assert.equal(resolveTimeEstimate({ count: 0 }, undefined), null);
  assert.equal(resolveTimeEstimate(sparse, gemini).estimatedTime, 40);
  assert.equal(resolveTimeEstimate({ ...sparse, count: 2 }, gemini).estimatedTime, 50);
  assert.equal(resolveTimeEstimate({ ...sparse, count: 3 }, gemini).estimatedTime, 60);
  assert.equal(resolveTimeEstimate(sparse, { estimatedTime: Infinity }).estimatedTime, 60);
  assert.equal(resolveTimeEstimate(sparse).subcategory, '일상');
  assert.equal(resolveTimeEstimate({ count: 1, weightedMinutes: 1 / 60 }).estimatedTime, 1);
  assert.equal(resolveTimeEstimate({ count: 1, weightedMinutes: 1_200 }).estimatedTime, 999);
});

test('일시정지한 시간을 제외한 측정값만 저장하고 재개와 재완료 시 중복 집계하지 않는다', () => {
  const task = { id: 'work', text: 'React 과제', completed: false };
  const pausedMs = getElapsedMs({ startedAt: 1_000, accumulatedMs: 0 }, 31_000);
  assert.equal(getElapsedMs({ startedAt: null, accumulatedMs: pausedMs }, 600_000), 30_000);
  const running = JSON.parse(JSON.stringify({ startedAt: 600_000, accumulatedMs: pausedMs }));
  const elapsedMs = getElapsedMs(running, 645_000);
  assert.equal(elapsedMs, 75_000);
  const date = '2026-12-06T01:00:00.000Z';
  const done = completeMeasuredTask(task, 2, elapsedMs, date);
  assert.strictEqual(completeMeasuredTask(done, 3, 100_000, date), done);
  assert.equal(getTaskHistory(JSON.parse(JSON.stringify([done])), task.text).weightedMinutes, 1.25);
  const reopened = reopenMeasuredTask(done);
  assert.equal(reopened.elapsedMs, 75_000);
  assert.equal(reopened.actualElapsedMs, null);
  assert.equal(getTaskHistory([reopened], task.text).count, 0);
  const finished = completeMeasuredTask(reopened, 2, reopened.elapsedMs + 30_000, date);
  assert.equal(getTaskHistory([finished], task.text).count, 1);
  assert.equal(getTaskHistory([finished].filter((item) => item.id !== task.id), task.text).count, 0);
  assert.equal(completeMeasuredTask(task, 2, undefined, date).actualElapsedMs, null);
});
