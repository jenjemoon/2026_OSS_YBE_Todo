import React from 'react';
import './App.css';

function Todo({ id, todo, onToggle, onDelete, onEdit }) {

  return (
    <li id='todo-item'>
      <p
        style={{
          textDecoration: todo.completed ? 'line-through' : 'none',
          opacity: todo.completed ? '0.5' : '1'
        }}
        className='todo-p'
      >
        {todo.text}
      </p>

      {/* estimated시간 표시  */}
      <p>{todo.category}</p>
       <p>예상 소요 시간: {todo.estimatedTime}분</p>
      {todo.actualTime !== null && (
        <p>실제 소요 시간: {todo.actualTime}분</p>
      )}
      <div className='buttons'>
        <button type='button' onClick={() => onToggle(id)}>
          {todo.completed ? 'Undo' : 'Complete'}
        </button>
        <button type='button' onClick={() => onDelete(id)}>Delete</button>

        {/* //22400330 백예원 */}
        <button
          type="button"
          onClick={() => {
            const newText = prompt( todo.text);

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