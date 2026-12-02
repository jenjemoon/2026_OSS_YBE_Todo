import { useState, useEffect } from 'react';
import './App.css';
import Todo from './Todo';
import TodoForm from './TodoForm';
import Header from '../component/Header/Header'
import Footer from '../component/Footer/Footer'


function App() {
  const [todos, setTodos] = useState(() => {
    const savedTodos = localStorage.getItem("todos");
    return savedTodos ? JSON.parse(savedTodos) : [];
  });


  // // 20261201 경빈 validation -> 유효성 검사 todoform에서 관리 
  // const [inputText, setInputText] = useState('');
  // const [error, setError] = useState('');


  const [categories, setCategories] = useState(() => {
    const savedCategories = localStorage.getItem("categories");
    return savedCategories ? JSON.parse(savedCategories) : ['취미', '과제', '공부', '일반'];
  });

  useEffect(() => {
    localStorage.setItem("todos", JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    localStorage.setItem("categories", JSON.stringify(categories));
  }, [categories]);

  const addTodo = (todo) => {
    setTodos([
      ...todos,
      { ...todo, completed: false, actualTime: null }
    ]);
  };

  const addnewCategory = (newCategory) => {
    if (categories.includes(newCategory)) {
      return;
    }
    setCategories([...categories, newCategory]);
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
        <div id='todo-container'>
          <h2 id='todo-list-header'>Today TODO List</h2>
          <TodoForm
            categories={categories}
            addTodo={addTodo}
            addnewCategory={addnewCategory}
          />
        </div>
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