import React, { useEffect, useRef, useState } from 'react';
import { categoryColors } from './categoryColors';
import Icon from './Icon';
import './App.css';

const todoDateFormat = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'numeric', day: 'numeric' });

// 1분 미만은 초, 그 이상은 분
function formatElapsed(ms) {
  const seconds = Math.floor(ms / 1000);
  return seconds < 60 ? `${seconds}초` : `${Math.floor(seconds / 60)}분`;
}

function Todo({
   id, todo, onToggle, onDelete, onEdit,
   onFocusTodo, isSelected,
   onStart, onPause, timerState = 'idle', elapsedMs = 0,
 }) {

  // 20261213 v3: 한 줄 = 카테고리 점 · 제목과 상태 한 줄 · 진행 막대 · 아이콘 버튼 · ⋯ 메뉴
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // 메뉴 바깥을 누르거나 Esc를 누르면 닫기
  useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointer = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setIsMenuOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };

    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isMenuOpen]);

  const showState = !todo.completed;
  const dateValue = todo.completed ? todo.completedAt : todo.createdAt;
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const elapsedClock = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:${String(elapsedSeconds % 60).padStart(2, '0')}`;
  const elapsedMinutes = Math.floor(elapsedMs / 60_000);
  const estimated = Number(todo.estimatedTime);
  const progressPercent = estimated > 0
    ? Math.min(100, (elapsedMs / 60_000 / estimated) * 100)
    : 0;

  const categoryLabel = todo.category === '기타' && todo.subcategory
    ? `기타 · ${todo.subcategory}`
    : todo.category;

  //백예원 - 오차율 수정
  // 예상 시간과 실제 시간의 차이 (완료한 일 한 줄 설명에 사용)
  const timeDifference = todo.actualTime - todo.estimatedTime;
  const timeStatus =
    timeDifference > 0 ? 'over' :
      timeDifference < 0 ? 'under' :
        'same';

  const stateText = {
    running: <em>진행 중 {elapsedClock}</em>,
    paused: `일시정지 · ${formatElapsed(elapsedMs)} 진행`,
    idle: '시작 전',
  }[timerState];

  return (
    <li className={`todo-item${isSelected ? ' is-selected' : ''}${showState ? ` state-${timerState}` : ''}`}>

      <span
        className="todo-dot"
        style={{ background: categoryColors.get(todo.category) }}
        aria-hidden="true"
      />

      {/* 제목 + 상태 한 줄 */}
      <div className="todo-main">
        {todo.completed ? (
          <p className="todo-p is-done">{todo.text}</p>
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

        <span className="todo-meta">
          {todo.completed ? (
            <>
              완료{dateValue && <> <time dateTime={dateValue}>{todoDateFormat.format(new Date(dateValue))}</time></>} · {categoryLabel} · 예상 {todo.estimatedTime}분
              {todo.actualTime != null && (
                <>
                  {' → 실제 '}{todo.actualTime}분{' '}
                  <span className={timeStatus}>
                    ({timeDifference > 0 ? '+' : ''}{timeDifference}분)
                  </span>
                </>
              )}
            </>
          ) : (
            <>
              {stateText} · {categoryLabel} · 예상 {todo.estimatedTime}분
              {dateValue && <> · 추가 <time dateTime={dateValue}>{todoDateFormat.format(new Date(dateValue))}</time></>}
            </>
          )}
        </span>
      </div>

      {/* 지금까지 진행한 만큼 막대로 */}
      {showState && elapsedMs > 0 ? (
        <span className="todo-progress">
          <span className="todo-progress-track" aria-hidden="true">
            <i style={{ width: `${progressPercent}%` }} />
          </span>
          {elapsedMinutes} / {todo.estimatedTime}분
        </span>
      ) : (
        <span className="todo-progress" aria-hidden="true" />
      )}

      <div className='buttons'>
        {showState && (
          <button
            type='button'
            className='icon-btn primary'
            onClick={timerState === 'running' ? onPause : () => onStart(id)}
            aria-label={timerState === 'running' ? '멈춤' : timerState === 'paused' ? '이어서' : '시작'}
            title={timerState === 'running' ? '멈춤' : timerState === 'paused' ? '이어서' : '시작'}
          >
            <Icon name={timerState === 'running' ? 'pause' : 'play'} />
          </button>
        )}

        <button
          type='button'
          className='icon-btn'
          onClick={() => onToggle(id)}
          aria-label={todo.completed ? '완료 취소' : '완료'}
          title={todo.completed ? '완료 취소' : '완료'}
        >
          <Icon name={todo.completed ? 'undo' : 'check'} />
        </button>

        {/* //22400330 백예원 수정 · 삭제는 ⋯ 메뉴 안으로 */}
        <div className="todo-menu" ref={menuRef}>
          <button
            type='button'
            className='icon-btn'
            aria-label='더 보기'
            aria-haspopup='menu'
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <Icon name="more" />
          </button>
          {isMenuOpen && (
            <div className="todo-menu-list" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsMenuOpen(false);
                  onEdit(id);
                }}
              >
                수정
              </button>
              <button
                type="button"
                role="menuitem"
                className="danger"
                onClick={() => {
                  setIsMenuOpen(false);
                  onDelete(id);
                }}
              >
                삭제
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export default Todo;
