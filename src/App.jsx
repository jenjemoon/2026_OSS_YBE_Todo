import { useState, useEffect, useRef } from 'react';
import './App.css';
import Todo from './Todo';
import { categoryColors } from './categoryColors';
import Header from '../component/Header/Header'
import Footer from '../component/Footer/Footer'
import TimeInputModal from './TimeInputModal';
import AddTodoModal from './AddTodoModal';
import CategoryStats from './Categorystats';
import TimeComparison from './Timecomparison';
function getElapsedMs(timer, now) {
  if (!timer) return 0;
  if(timer.startedAt === null) return timer.accumulatedMs;

  return timer.accumulatedMs + Math.max(0, now - timer.startedAt);
}

// 저장된 할 일 불러오기: 데이터가 깨져 있어도 화면은 정상으로 열리도록 검사
function loadTodos() {
  const savedTodos = localStorage.getItem("todos");
  if (!savedTodos) return [];

  let parsed = null;
  try {
    parsed = JSON.parse(savedTodos);
  } catch {
    // 아래에서 원본을 백업
  }

  const validTodos = Array.isArray(parsed)
    ? parsed.filter((todo) => todo && typeof todo.text === 'string')
    : [];

  // 버려지는 데이터가 있으면 덮어쓰기 전에 원본 보관
  if (!Array.isArray(parsed) || validTodos.length !== parsed.length) {
    localStorage.setItem("todos-backup", savedTodos);
  }

  return validTodos.map((todo) => ({
    ...todo,
    id: todo.id ?? crypto.randomUUID(),
    category: todo.category === '일반' ? '기타' : todo.category,
  }));
}

function App() {
  const [todos, setTodos] = useState(loadTodos);


  // // 20261201 경빈 validation -> 유효성 검사 todoform에서 관리
  // const [inputText, setInputText] = useState('');
  // const [error, setError] = useState('');


  const categories = [...categoryColors.keys()];
  //카테고리 단순화 - 사용자의 추가 / 수정 불가



  const [isModalOpen, setIsModalOpen] = useState(false);
  const [listTab, setListTab] = useState('remaining'); // 'remaining' | 'done'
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
       // deleteTodo 안에서는 삭제 대상 todoId 사용
    pausedTimers.current.delete(todoId);

    if (timer?.todoId === todoId) setTimer(null);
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

    // 타이머 완료 모달에 측정 시간 넘기기.
    // 20261212 경빈
    const todoTimer = timer?.todoId === todoId ? timer : pausedTimers.current.get(todoId);
    const measureMinutes = todoTimer
      ? Math.max(1, Math.ceil(getElapsedMs(todoTimer, Date.now()) / 60_000))
      : null;

    setSuggestedActualTime(
      measureMinutes !== null && measureMinutes <= 999 ? String(measureMinutes) : ''
    );    setIsModalOpen(true);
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
    pausedTimers.current.delete(selectedTodoId);
    if (timer?.todoId === selectedTodoId) setTimer(null);
    setIsModalOpen(false);
    setSelectedTodoId(null);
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

  // 목록에 보여줄 항목 (선택한 탭 기준)
  const listTodos = listTab === 'done'
    ? filteredTodos.filter((todo) => todo.completed)
    : remainingTodos;
  const listLabel = listTab === 'done' ? '완료한' : '남은';

  // 완료된 할 일 중 실제 시간이 기록된 항목의 총 시간을 계산
  const trackedCompletedTodos = completedTodos.filter(
    (todo) => todo.actualTime != null && Number.isFinite(Number(todo.actualTime))
  );
  const totalActualMinutes = trackedCompletedTodos.reduce(
    (sum, todo) => sum + Number(todo.actualTime), 0
  );


  // 시간을 읽기 쉬운 시:분 형태로 변환
  const formatMinutes = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  // 20261212 타이머 상태 추가 -경빈

  const [timer, setTimer] = useState(null);
  const [now, setNow] = useState(Date.now);
  const [focusedTodoId, setFocusedTodoId] = useState(null);
  const pausedTimers = useRef(new Map());
  const activeTodo = timer
    ? todos.find((todo) => todo.id === timer.todoId && !todo.completed)
    : null;

  const focusedTodo = todos.find(
    (todo) => todo.id === focusedTodoId && !todo.completed
  );
  
  const currentTodo = activeTodo ?? focusedTodo ?? remainingTodos[0];

  const elapsed = Math.floor(getElapsedMs(timer, now) / 1000);

  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2,'0')}`;
  const tabTitle = activeTodo
      ? `${timer.startedAt === null ? '일시정지 ' : ''}${clock} · Y:BE`
      : null;

    useEffect(() => {
      if (!tabTitle) return;

      const previousTitle = document.title;
      document.title = tabTitle;

      return () => {
        document.title = previousTitle;
      };
    }, [tabTitle]);
  const estimatedSeconds = Number(currentTodo?.estimatedTime) * 60;
  const remainingSeconds = Math.max(0, estimatedSeconds - elapsed);
  const barTotalSeconds = Math.max(estimatedSeconds, elapsed);
  const overtimeSeconds = Math.max(0, elapsed - estimatedSeconds);

  const plannedPercent = estimatedSeconds > 0
    ? (Math.min(elapsed, estimatedSeconds) / barTotalSeconds) * 100
    : 0;

  const overtimePercent = estimatedSeconds > 0
    ? (overtimeSeconds / barTotalSeconds) * 100
    : 0;

  const [suggestedActualTime, setSuggestedActualTime] = useState('');

  useEffect(() => {
    if (!timer || timer.startedAt === null) return;

    const intervalId = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(intervalId);
  }, [timer]);

  const startTimer = (todoId) => {
    if(timer) return;

    const startedAt = Date.now();
    setNow(startedAt);
    const accumulatedMs = pausedTimers.current.get(todoId)?.accumulatedMs ?? 0;
    pausedTimers.current.delete(todoId);
    setFocusedTodoId(todoId);
    setTimer({ todoId, startedAt, accumulatedMs });
  };

  const focusTodo = (todoId) => {
    if (timer?.todoId === todoId) return;

    const timeStamp = Date.now();

    if(timer) {
      pausedTimers.current.set(timer.todoId, {
        ...timer,
        startedAt: null,
        accumulatedMs: getElapsedMs(timer, timeStamp),
      });
    }

    const restoredTimer = pausedTimers.current.get(todoId) ?? null;
    

    setFocusedTodoId(todoId);
    setNow(timeStamp);
    setTimer(restoredTimer);
  }
  const toggleTimerPause = () => {
  if (!timer) return;

  const timestamp = Date.now();
  setNow(timestamp);

  if (timer.startedAt === null) {
    setTimer({ ...timer, startedAt: timestamp });
  } else {
    setTimer({
      ...timer,
      startedAt: null,
      accumulatedMs: getElapsedMs(timer, timestamp),
    });
  }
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
          {/* 다음 할 일 */}
          <section className="dashboard-card current-card">
            <div className="card-heading">
              <h2><span className="heading-icon">◷</span> 지금 하는 일</h2>
              <span className="card-arrow">›</span>
            </div>
            {currentTodo ? (
              <div className="current-content">
                <p className="current-title">{currentTodo.text}</p>
                <div className="current-time">
                  {activeTodo ? clock : `${currentTodo.estimatedTime}분`}
                  <span>
                    {activeTodo ? ` 경과 · 예상 ${currentTodo.estimatedTime}분` : ' 예상'}
                  </span>
                </div>
                <div className="progress-track" aria-hidden="true">
                  <span style={{ width: `${plannedPercent}%` }} />
                  <span
                    className='progress-overtime'
                    style={{width: `${overtimePercent}%`}}
                    />
                </div>

                {activeTodo && estimatedSeconds > 0 && (
                  <p className="current-timer-caption">
                    {overtimeSeconds > 0
                      ? `예상 시간 ${Math.ceil(overtimeSeconds / 60)}분 초과`
                      : remainingSeconds === 0
                        ? '예상 시간 도달'
                        : `예상 시간까지 ${Math.ceil(remainingSeconds / 60)}분 남음`}
                  </p>
                )}
                {activeTodo && (
                  <button type="button" onClick={toggleTimerPause}>
                    {timer.startedAt === null ? '재개' : '일시정지'}
                  </button>
                )}
                <span className="current-category">{currentTodo.category}</span>
                <button
                type="button"
                onClick={() => {
                  if (activeTodo) toggleTodo(currentTodo.id);
                  else startTimer(currentTodo.id);
                }}
              >
                {activeTodo ? '완료' : '시작'}
              </button>
              </div>
            ) : (
              <p className="empty-message">할 일 목록에서 지금 할 일을 골라 주세요.</p>
            )}
          </section>

          {/* 전체 실제 소요 시간 */}
          <section className="dashboard-card savings-card">
            <div className="card-heading">
              <h2>전체 실제 소요 시간</h2>
            </div>
            <div className="saving-number">{formatMinutes(totalActualMinutes)}</div>
            <p className="saving-caption">
              실제 시간이 기록된 완료 할 일 {trackedCompletedTodos.length}개 기준
            </p>
          </section>

          {/* 새 할 일 추가 */}
          <button
            type="button"
            className="dashboard-card add-card"
            onClick={() => setIsAddModalOpen(true)}
          >
            <span className="add-plus">+</span>
            <strong>새 할 일 추가</strong>
          </button>

          {/* 할 일 목록 */}
          <section className="dashboard-card remaining-card">
            <div className="card-heading">
              <h2>할 일 목록</h2>
              <div className="list-tabs">
                <button type="button" aria-pressed={listTab === 'remaining'} onClick={() => setListTab('remaining')}>남은 일</button>
                <button type="button" aria-pressed={listTab === 'done'} onClick={() => setListTab('done')}>완료</button>
              </div>
            </div>
            {listTodos.length > 0 ? (
              <ul id="todo-list">
                {listTodos.map((todo) => (
                  <Todo
                    key={todo.id}
                    id={todo.id}
                    todo={todo}
                    onDelete={deleteTodo}
                    onToggle={toggleTodo}
                    onEdit={editTodo}
                    onFocusTodo={focusTodo}
                    isSelected={!todo.completed && currentTodo?.id === todo.id}
                  />
                ))}
              </ul>
            ) : (
              <p className="empty-message">{listLabel} 할 일이 없습니다.</p>
            )}
            <p className="remaining-count">{listLabel} 할 일 {listTodos.length}개</p>
          </section>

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

          {/* 카테고리별 시간 분석 */}
          <CategoryStats todos={todos} categories={categories} />

          {/* 예상 시간과 실제 시간 비교 */}
          <TimeComparison todos={todos} />
        </div>

        <TimeInputModal
          isOpen={isModalOpen}
          onClose={closeTimeModal}
          onComplete={completeTodo}
          todo={todos.find((todo) => todo.id === selectedTodoId)}
          initialActualTime={suggestedActualTime}
        />
        <AddTodoModal
          isOpen={isAddModalOpen || isEditModalOpen}
          onAdd={isEditModalOpen ? saveEditTodo : addTodo}
          onClose={isEditModalOpen ? closeEditModal : () => setIsAddModalOpen(false)}
          editingTodo={selectedEditTodo}
        />
      </main>
      <Footer />
    </div>
  );

}

export default App;