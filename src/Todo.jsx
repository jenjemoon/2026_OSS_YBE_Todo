import React from 'react';
import { categoryColors } from './categoryColors';
import './App.css';

function Todo({
   id, todo, onToggle, onDelete, onEdit,
   onStartTimer, timerBusy, elapsedSeconds,
 }) {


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
    <li className='todo-item'>

      {/* Todo 제목 */}
      <div className="todo-header">
        <p
          style={{
            textDecoration: todo.completed ? 'line-through' : 'none',
            opacity: todo.completed ? '0.5' : '1'
          }}
          className='todo-p'
        >
          {todo.text}
        </p>

        {/* estimated시간 표시 */}
        <span className="todo-category" style={{ '--category-color': categoryColors.get(todo.category) }}>{todo.category === '기타' && todo.subcategory
  ? `기타 · ${todo.subcategory}`
  : todo.category}</span>
      </div>

      {/* 백예원 - 시간 비교 코드 */}
      <div className="todo-time-info">

        <div className="time-box">
          <span className="time-label">예상 시간</span>
          <span className="time-value">
            {todo.estimatedTime}분
          </span>
        </div>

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
        {!todo.completed && (
          elapsedSeconds !== null ? (
            <span>{Math.floor(elapsedSeconds / 60)}분 {elapsedSeconds % 60}초</span>
        ) : ( 
          <button type='button' onClick={() => onStartTimer(id)} disabled={timerBusy}>
            시작
          </button>
          )
        )}
        <button type='button' onClick={() => onToggle(id)}>
          {todo.completed ? 'Undo' : 'Complete'}
        </button>

        <button type='button' onClick={() => onDelete(id)}>
          Delete
        </button>          {/* //22400330 백예원 */}
        <button
          type="button"
          onClick={() => onEdit(id)}
        >
          Edit
        </button>
      </div>
    </li>
  );
}

export default Todo;