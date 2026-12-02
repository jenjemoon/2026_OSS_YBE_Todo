import { useState, useEffect } from 'react';
import './App.css';
import Todo from './Todo';
import Header from '../component/Header/Header'
import Footer from '../component/Footer/Footer'


function App() {
  const [todos, setTodos] = useState(() => {
    const savedTodos = localStorage.getItem("todos");
    return savedTodos ? JSON.parse(savedTodos) : [];
  });
  // 20261201 경빈 validation
  const [inputText, setInputText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    localStorage.setItem("todos", JSON.stringify(todos));
  }, [todos]);

  const addTodo = (e) => {
    e.preventDefault();

    const trimmedText = inputText.trim();

    if (trimmedText === '') {
      setError('할 일을 입력해 주세요.');
      return;
    }

    setTodos([
      ...todos,
      { text: trimmedText, completed: false }
    ]);

    setInputText('');
    setError('');
  };

  const deleteTodo = (index) => {
    const newList = todos.filter((_, id) => index !== id);
    setTodos(newList);
  };

  const toggleTodo = (index) => {
    const newList = todos.map((todo, id) => {
      if (id === index) {
        return { ...todo, completed: !todo.completed };
      }
      return todo;
    });
    setTodos(newList);
  };

  //22400330 백예원 - edit 
  const editTodo = (index, newText) => {
    const inputText = newText.trim();

    if (inputText === '') {
      return;
    }

    const newList = todos.map((todo, id) => {
      if (id === index) {
        return { ...todo, text: inputText };
      }
      return todo;
    });
    setTodos(newList);
  };



  return (
    <div id='main-container'>
      <Header />
      <main>
        <form onSubmit={addTodo}>
          <div id='todo-container'>
            <h2 id='todo-list-header'>오늘의 할 일</h2>
            <div id='todo-input-group'>
              <input
                type="text"
                value={inputText}
                //20261201 경빈 validation 
                // 사용자가 다시 정상적인 값 입력하면 오류 메시지도 사라지도록 수정
                // onChange={(e) => setInputText(e.target.value)}
                onChange={(e) => {
                  setInputText(e.target.value);

                  if (e.target.value.trim() !== '') {
                    setError('');
                  }
                }}
                placeholder='어떤 일을 할 예정인가요?'
                maxLength={100}
              />
              <button type="submit" id='submit_button'>추가</button>
            </div>
            {error && (
              <p className="error-message">{error}</p>
            )}
          </div>
        </form>
        <ul id='todo-list'>
          {todos?.map((todo, id) => {
            return <Todo 
            key={id} id={id} todo={todo} 
            onDelete={deleteTodo} onToggle={toggleTodo} onEdit={editTodo} />
          })}
        </ul>
      </main>
      <Footer />
    </div>
  );
}

export default App;