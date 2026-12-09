import { useState, useEffect } from 'react';
import './App.css';
import Todo from './Todo';
import Header from '../component/Header/Header'
import Footer from '../component/Footer/Footer'
import TimeInputModal from './TimeInputModal';
import AddTodoModal from './AddTodoModal';
import CategoryStats from './Categorystats';
import EditModal from './EditModal';

// 20261204 경빈 todos초기화 부분 수정
function App() {
  const [todos, setTodos] = useState(() => {
    const savedTodos = localStorage.getItem("todos");
    //return savedTodos ? JSON.parse(savedTodos) : [];

    if (!savedTodos) {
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


  const categories = ['일반', '과제', '공부', '운동', '기타'];
  //카테고리 단순화 - 사용자의 추가 / 수정 불가 



  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTodoId, setSelectedTodoId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('전체');
  // 백예원 - Todo 수정 모달
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEditTodo, setSelectedEditTodo] = useState(null);

  useEffect(() => {
    localStorage.setItem("todos", JSON.stringify(todos));
  }, [todos]);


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

  // 경빈id 리팩토링 20261204 
  // 삭제를 id 기준으로 바꿈
  //const deleteTodo = (index) => {
  const deleteTodo = (todoId) => {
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

    if (!selectedTodo) {
      return;
    }
    if (selectedTodo.completed) {
      setTodos((prevTodos) =>
        prevTodos.map((todo) =>
          todo.id === todoId
            ? {
              ...todo, completed: false, actualTime: null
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
  //22400330 백예원 - edit
  // 수정할 Todo 선택
  const editTodo = (todoId) => {
    const selectedTodo = todos.find((todo) => todo.id === todoId);

    if (!selectedTodo) {
      return;
    }

    setSelectedEditTodo(selectedTodo);
    setIsEditModalOpen(true);
  };

  // 수정된 Todo 저장
  const saveEditTodo = (updatedData) => {
    setTodos((prevTodos) =>
      prevTodos.map((todo) =>
        todo.id === selectedEditTodo.id
          ? { ...todo, ...updatedData }
          : todo
      )
    );

    setIsEditModalOpen(false);
    setSelectedEditTodo(null);
  };

  // 수정 모달 닫기
  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setSelectedEditTodo(null);
  };

  // 새 할 일 모달 표시
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // 상단 카테고리에서 선택한 항목만 표시
  const filteredTodos = selectedCategory === '전체'
    ? todos
    : todos.filter((todo) => todo.category === selectedCategory);

  const completedTodos = todos.filter((todo) => todo.completed);
  const remainingTodos = filteredTodos.filter((todo) => !todo.completed);
  const completionRate = todos.length === 0
    ? 0
    : Math.round((completedTodos.length / todos.length) * 100);

  // 예상 시간보다 실제 시간이 짧았던 만큼을 절약 시간으로 계산
  const savedMinutes = completedTodos.reduce((sum, todo) => {
    if (todo.actualTime == null) return sum;
    return sum + Math.max(0, Number(todo.estimatedTime) - Number(todo.actualTime));
  }, 0);

  // 현재 진행 중인 할 일은 아직 완료하지 않은 첫 번째 항목으로 표시
  const currentTodo = remainingTodos[0];

  // 시간을 읽기 쉬운 시:분 형태로 변환
  const formatMinutes = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  return (
    <div id='main-container'>
      <Header
        todos={todos}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      <main className="dashboard">
        <div className="dashboard-grid">
          {/* 진행 중인 할 일 */}
          <section className="dashboard-card current-card">
            <div className="card-heading">
              <h2><span className="heading-icon">◷</span> 진행 중인 할 일</h2>
              <span className="card-arrow">›</span>
            </div>
            {currentTodo ? (
              <div className="current-content">
                <p className="current-title">{currentTodo.text}</p>
                <div className="current-time">{currentTodo.estimatedTime}분 <span>예상</span></div>
                <div className="progress-track"><span /></div>
                <span className="current-category">{currentTodo.category}</span>
              </div>
            ) : (
              <p className="empty-message">진행 중인 할 일이 없습니다.</p>
            )}
          </section>

          {/* 절약 시간 */}
          <section className="dashboard-card savings-card">
            <div className="card-heading">
              <h2><span className="heading-icon">ϟ</span> 오늘의 시간 절약</h2>
              <span className="card-arrow">›</span>
            </div>
            <div className="saving-number">{formatMinutes(savedMinutes)}</div>
            <p className="saving-caption">예상 시간보다 절약한 시간</p>
            <div className="saving-bars" aria-hidden="true">
              {[25, 34, 42, 58, 76, 92].map((height, index) => (
                <span key={index} style={{ height: `${height}%` }} />
              ))}
            </div>
          </section>

          {/* 카테고리별 시간 분석 */}
          <CategoryStats todos={todos} categories={categories} />

          {/* 완료 현황 */}
          <section className="dashboard-card completion-card">
            <div className="card-heading">
              <h2><span className="heading-icon">✓</span> 완료한 할 일</h2>
              <span className="card-arrow">›</span>
            </div>
            <div className="completion-content">
              <div className="completion-ring" style={{ '--completion': `${completionRate}%` }}>
                <strong>{completionRate}%</strong>
              </div>
              <div className="completion-legend">
                <p><i className="legend-completed" /> 완료 <strong>{completedTodos.length}개</strong></p>
                <p><i className="legend-remaining" /> 남은 <strong>{todos.length - completedTodos.length}개</strong></p>
              </div>
            </div>
          </section>

          {/* 남은 할 일 */}
          <section className="dashboard-card remaining-card">
            <div className="card-heading">
              <h2><span className="heading-icon">☷</span> 남은 할 일</h2>
              <span className="card-arrow">›</span>
            </div>
            {remainingTodos.length > 0 ? (
              <ul id="todo-list">
                {remainingTodos.map((todo) => (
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
            ) : (
              <p className="empty-message">남은 할 일이 없습니다. 수고하셨습니다!</p>
            )}
            <p className="remaining-count">남은 할 일 {remainingTodos.length}개</p>
          </section>

          {/* 새 할 일 추가 */}
          <button
            type="button"
            className="dashboard-card add-card"
            onClick={() => setIsAddModalOpen(true)}
          >
            <span className="add-plus">+</span>
            <strong>새 할 일 추가</strong>
            <span>오늘도 화이팅해요!</span>
          </button>
        </div>

        <TimeInputModal
          isOpen={isModalOpen}
          onClose={closeTimeModal}
          onComplete={completeTodo}
        />
        <EditModal
          isOpen={isEditModalOpen}
          onClose={closeEditModal}
          onSave={saveEditTodo}
          todo={selectedEditTodo}
          categories={categories}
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