import React from 'react';
import { categoryColors } from './categoryColors';
import './App.css';

function Todo({ id, todo, onToggle, onDelete, onEdit }) {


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
    <li id='todo-item'>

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
        <span className="todo-category" style={{ '--category-color': categoryColors.get(todo.category) }}>{todo.category}</span>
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
                  timeStatus === 'over' ? `${errorRate.toFixed(1)}% 초과` :
                    timeStatus === 'under' ? `${errorRate.toFixed(1)}% 단축` :
                      '동일'
                }
              </span>
            </div>
          </>
        )}
      </div>

        <div className='buttons'>
          <button type='button' onClick={() => onToggle(id)}>
            {todo.completed ? '완료 취소' : '완료'}
          </button>

          <button type='button' onClick={() => onDelete(id)}>
            삭제
          </button>

          {/* //22400330 백예원 */}
          {/* <button
            type="button"
            onClick={() => {
              const newText = prompt(todo.text);

              if (newText !== null && newText.trim() !== '') {
                onEdit(id, newText.trim());
              }
            }}
          >
            수정
          </button> */}
          {/* 경빈 20261206 수정버튼 */}
          <button type='button' onClick={() => onEdit(id)}>
            수정
          </button>
        </div>
    </li>
  );
}

export default Todo;