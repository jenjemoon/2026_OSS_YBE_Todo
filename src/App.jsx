import { useState, useEffect } from 'react';
import './App.css';
import Todo from './Todo';
import TodoForm from './TodoForm';
import Header from '../component/Header/Header'
import Footer from '../component/Footer/Footer'
import TimeInputModal from './TimeInputModal';
import AddTodoModal from './AddTodoModal';

// 20261204 경빈 todos초기화 부분 수정
function App() {
  const [todos, setTodos] = useState(() => {
    const savedTodos = localStorage.getItem("todos");
    //return savedTodos ? JSON.parse(savedTodos) : [];

    if(!savedTodos) {
      return [];
    }
    const parsedTodos = JSON.parse(savedTodos);

      return parsedTodos.map((todo) => ({
        ...todo,
        id: todo.id ?? crypto.randomUUID(),
      }));
  }); 


  // // 20261201 경빈 validation -> 유효성 검사 todoform에서 관리 
  // const [inputText, setInputText] = useState('');
  // const [error, setError] = useState('');


    const [categories, setCategories] = useState(() => {
    const savedCategories = localStorage.getItem("categories");
    return savedCategories ? JSON.parse(savedCategories) : ['취미', '과제', '공부', '일반'];
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTodoId, setSelectedTodoId] = useState(null);

  useEffect(() => {
    localStorage.setItem("todos", JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    localStorage.setItem("categories", JSON.stringify(categories));
  }, [categories]);

  // 20261204 경빈 id 리팩토링
  const addTodo = (todo) => {
    const newTodo = {
      ...todo,
      id: crypto.randomUUID(),
      completed: false,
      actualTime: null
    };
    setTodos((prevTodos) => [...prevTodos, newTodo]);
  };

  const addnewCategory = (newCategory) => {
    if (categories.includes(newCategory)) {
      return;
    }
    setCategories([...categories, newCategory]);
  };

  // 경빈id 리팩토링 20261204 
  // 삭제를 id 기준으로 바꿈
  //const deleteTodo = (index) => {
    const deleteTodo = (todoId) =>{
    //const newList = todos.filter((_, id) => index !== id);
    //setTodos(newList);
    setTodos((prevTodos) =>
      prevTodos.filter((todo) => todo.id !== todoId)
    );

    if (selectedTodoId === todoId) {
      closeTimeModal();
    }
  };
  // 경빈 20261204 id 리팩토링
  // 완료 버튼 / 완료 취소 id기준으로 바꾸기
  // const toggleTodo = (index) => {
  //   if (todos[index].completed) {
  //     const newList = todos.map((todo, id) => {
  //       if (id === index) {
  //         return { ...todo, completed: false, actualTime: null };
  //       }
  //       return todo;
  //     });
  //     setTodos(newList);
  //     return;
  //   }
    const toggleTodo = (todoId) => {
      const selectedTodo = todos.find((todo) => todo.id ===
    todoId);

      if(!selectedTodo) {
        return;
      }
      if (selectedTodo.completed) {
        setTodos((prevTodos) =>
          prevTodos.map((todo) =>
            todo.id === todoId
              ? { ...todo, completed: false, actualTime: null
              }
              : todo
          )
        );
        return;
      }
    // setSelectedTodoId(index);
      setSelectedTodoId(todoId);

    setIsModalOpen(true);
  };
//  경빈 Id리팩토링 수정
// 20261204 실제 시간 입력 후 완료 처리 바꿈

  const completeTodo = (actualTime) => {
    setTodos((prevTodos) =>
      prevTodos.map((todo) =>
        todo.id === selectedTodoId
          ? { ...todo, completed: true, actualTime }
          : todo
      )
    );
    setIsModalOpen(false);
    setSelectedTodoId(null);
    // const newList = todos.map((todo, id) => {
    //   if (id === selectedTodoId) {
    //     return { ...todo, completed: true, actualTime: actualTime };
    //   }
    //   return todo;
    };



  const closeTimeModal = () => {
    setIsModalOpen(false);
    setSelectedTodoId(null);
  };

  //22400330 백예원 - edit 
  // 20261204 경빈 수정부분 id 기준으로 바꿈
  const editTodo = (todoId, newText) => {
    const inputText = newText.trim();

    if (inputText === '') {
      return;
    }

    // const newList = todos.map((todo, id) => {
    //   if (id === index) {
    //     return { ...todo, text: inputText };
    //   }
    //   return todo;
    // });
    setTodos((prevTodos) =>
     prevTodos.map((todo) =>
      todo.id === todoId
        ? {...todo, text: inputText }
        : todo
    )
    );
    //setTodos(newList);
  };

  const [isAddModalOpen, setIsAddModalOpen] = 
  useState(false);

  return (
    <div id='main-container'>
      <Header todos={todos} />
      <main>
        <div id='todo-container'>
          <h2 id='todo-list-header'>Today TODO List</h2>
          <button type='button' onClick={() =>
            setIsAddModalOpen(true)}>
                새 할 일 
            </button>
          <TodoForm
            categories={categories}
            addTodo={addTodo}
            addnewCategory={addnewCategory}
          />
        </div>
        <ul id='todo-list'>
          {todos.map((todo) => (
            <Todo
              key={todo.id}
              id={todo.id}
              todo={todo}
              onDelete={deleteTodo}
              onToggle={toggleTodo}
              onEdit={editTodo}
              />
          ))}
        </ul>
        <TimeInputModal
          isOpen={isModalOpen}
          onClose={closeTimeModal}
          onComplete={completeTodo}
        />
        <AddTodoModal
          isOpen={isAddModalOpen}
          onAdd={addTodo}
          onClose={() => setIsAddModalOpen(false)}
          />
      </main>
      <Footer />
    </div>
  );
  
}

export default App;