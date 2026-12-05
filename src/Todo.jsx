import React from 'react';
import './App.css';

function Todo({ id, todo, onToggle, onDelete, onEdit }) {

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
        <span className="todo-category">{todo.category}</span>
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

            <div className="time-box error-rate-box">
              <span className="time-label">오차율</span>
              <span className="time-value">
                {todo.estimatedTime > 0
                  ? (Math.abs(todo.actualTime - todo.estimatedTime)
                      / todo.estimatedTime * 100).toFixed(1) + '%'
                  : '계산 불가'}
              </span>
            </div>
          </>
        )}
      </div>

      <div className='buttons'>
        <button type='button' onClick={() => onToggle(id)}>
          {todo.completed ? 'Undo' : 'Complete'}
        </button>

        <button type='button' onClick={() => onDelete(id)}>
          Delete
        </button>

        {/* //22400330 백예원 */}
        <button
          type="button"
          onClick={() => {
            const newText = prompt(todo.text);

            if (newText !== null && newText.trim() !== '') {
              onEdit(id, newText.trim());
            }
          }}
        >
          Edit
        </button>
      </div>
    </li>
  );
}

export default Todo;