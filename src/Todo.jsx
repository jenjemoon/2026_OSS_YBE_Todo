import React from 'react';
import { categoryColors } from './categoryColors';
import './App.css';

function Todo({
   id, todo, onToggle, onDelete, onEdit,
   onFocusTodo, isSelected,
   onStart, onPause, timerState = 'idle', elapsedMs = 0,
 }) {

  // 20261213 진행 상태 표시: 진행 중 / 일시정지 / 시작 전
  const elapsedMinutes = Math.floor(elapsedMs / 60_000);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const elapsedClock = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:${String(elapsedSeconds % 60).padStart(2, '0')}`;
  const estimated = Number(todo.estimatedTime);
  const progressPercent = estimated > 0
    ? Math.min(100, (elapsedMs / 60_000 / estimated) * 100)
    : 0;
  const showState = !todo.completed;


  //백예원 - 오차율 수정 
  // 예상 시간과 실제 시간의 차이
  const timeDifference = todo.actualTime - todo.estimatedTime;

  // 예상 시간 대비 차이의 비율
  const errorRate = todo.estimatedTime > 0
    ? Math.abs(timeDifference) / todo.estimatedTime * 100
    : null;
  const timeStatus =
    timeDifference > 0 ? 'over' :
      timeDifference < 0 ? 'under' :
        'same';

  return (
    <li className={`todo-item${isSelected ? ' is-selected' : ''}${showState ? ` state-${timerState}` : ''}`}>

      {/* Todo 제목 */}
      <div className="todo-header">
        {todo.completed ? (
          <p className="todo-p" style={{ textDecoration: 'line-through', opacity: 0.5 }}>
            {todo.text}
          </p>
        ) : (
          <button
            type="button"
            className="todo-p todo-title-button"
            aria-pressed={isSelected}
            onClick={() => onFocusTodo(id)}
          >
            {todo.text}
          </button>
        )}

        {/* estimated시간 표시 */}
        <span className="todo-category" style={{ '--category-color': categoryColors.get(todo.category) }}>{todo.category === '기타' && todo.subcategory
  ? `기타 · ${todo.subcategory}`
  : todo.category}</span>

        {showState && timerState === 'running' && (
          <span className="state-chip running"><i className="state-dot" aria-hidden="true" />진행 중 {elapsedClock}</span>
        )}
        {showState && timerState === 'paused' && (
          <span className="state-chip paused"><i className="state-pause-icon" aria-hidden="true" />일시정지 · {elapsedSeconds < 60 ? `${elapsedSeconds}초` : `${elapsedMinutes}분`} 진행</span>
        )}
        {showState && timerState === 'idle' && (
          <span className="state-chip idle"><i className="state-idle-icon" aria-hidden="true" />시작 전</span>
        )}
      </div>

      {/* 백예원 - 시간 비교 코드 */}
      <div className="todo-time-info">

        <div className="time-box">
          <span className="time-label">예상 시간</span>
          <span className="time-value">
            {todo.estimatedTime}분
          </span>
        </div>

        {/* 지금까지 진행한 만큼 막대로 */}
        {showState && elapsedMs > 0 && (
          <span className="todo-progress">
            <span className="todo-progress-track" aria-hidden="true">
              <i style={{ width: `${progressPercent}%` }} />
            </span>
            <b>{elapsedMinutes}</b> / {todo.estimatedTime}분
          </span>
        )}

        {todo.actualTime != null && (
          <>
            <div className="time-box">
              <span className="time-label">실제 시간</span>
              <span className="time-value">
                {todo.actualTime}분
              </span>
            </div>

            <div className="time-box error-box">
              <span className="time-label">오차</span>
              <span className="time-value">
                {todo.actualTime - todo.estimatedTime > 0 ? '+' : ''}
                {todo.actualTime - todo.estimatedTime}분
              </span>
            </div>
            <div className={`time-box error-rate-box ${timeStatus}`}>
              <span className="time-label">시간 분석</span>
              <span className="time-value">
                {errorRate === null ? '계산 불가' :
                  timeStatus === 'over' ? `${Math.round(errorRate)}% 초과` :
                    timeStatus === 'under' ? `${Math.round(errorRate)}% 단축` :
                      '동일'
                }
              </span>
            </div>
          </>
        )}
      </div>

      <div className='buttons'>
        {showState && timerState === 'running' && (
          <button type='button' className='timer-action pause' onClick={onPause}>
            Ⅱ 멈춤
          </button>
        )}
        {showState && timerState !== 'running' && (
          <button type='button' className={`timer-action ${timerState === 'paused' ? 'resume' : 'start'}`} onClick={() => onStart(id)}>
            {timerState === 'paused' ? '▶ 이어서' : '▶ 시작'}
          </button>
        )}
        <button type='button' onClick={() => onToggle(id)}>
          {todo.completed ? '완료 취소' : '완료'}
        </button>

        <button type='button' onClick={() => onDelete(id)}>
          삭제
        </button>          {/* //22400330 백예원 */}
        <button
          type="button"
          onClick={() => onEdit(id)}
        >
          수정
        </button>
      </div>
    </li>
  );
}

export default Todo;