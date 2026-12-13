import { useState, useEffect } from 'react';
import './App.css';
import Todo from './Todo';
import { categoryColors } from './categoryColors';
import Header from '../component/Header/Header'
import Footer from '../component/Footer/Footer'
import TimeInputModal from './TimeInputModal';
import AddTodoModal from './AddTodoModal';
import Icon from './Icon';
import WeeklyReview from './WeeklyReview';
import { completeMeasuredTask, getElapsedMs, isMeasuredDuration, reopenMeasuredTask } from './timeEstimate';
// 경과 시간을 짧게: 1분 미만은 초, 그 이상은 분
function formatElapsedShort(ms) {
  const seconds = Math.floor(ms / 1000);
  return seconds < 60 ? `${seconds}초` : `${Math.floor(seconds / 60)}분`;
}

function normalizeTodoDate(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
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

  return validTodos.map(({ completeAt, ...todo }) => ({
    ...todo,
    id: todo.id ?? crypto.randomUUID(),
    category: todo.category === '일반' ? '기타' : todo.category,
    createdAt: normalizeTodoDate(todo.createdAt),
    completedAt: todo.completed
      ? normalizeTodoDate(todo.completedAt) ?? normalizeTodoDate(completeAt)
      : null,
  }));
}

// 진행 중이던 타이머 불러오기: 새로고침해도 시간이 이어지도록
function loadTimer() {
  try {
    const saved = JSON.parse(localStorage.getItem("timer"));
    if (saved && typeof saved.todoId === 'string'
      && (saved.accumulatedMs === 0 || isMeasuredDuration(saved.accumulatedMs))
      && (saved.startedAt === null || (isMeasuredDuration(saved.startedAt) && saved.startedAt <= Date.now()))) {
      return saved;
    }
  } catch {
    // 깨진 값이면 타이머 없이 시작
  }
  return null;
}

// 할 일 상태 정렬 순서: 진행 중 → 일시정지 → 시작 전
const STATE_ORDER = { running: 0, paused: 1, idle: 2, done: 3 };

function App() {
  const [todos, setTodos] = useState(loadTodos);


  // // 20261201 경빈 validation -> 유효성 검사 todoform에서 관리
  // const [inputText, setInputText] = useState('');
  // const [error, setError] = useState('');


  const categories = [...categoryColors.keys()];
  //카테고리 단순화 - 사용자의 추가 / 수정 불가



  const [isModalOpen, setIsModalOpen] = useState(false);
  const [listTab, setListTab] = useState('remaining'); // 'remaining' | 'done'
  const [listSort, setListSort] = useState('status');
  const [selectedTodoId, setSelectedTodoId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('전체');
  // 백예원 - Todo 수정 모달
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEditTodo, setSelectedEditTodo] = useState(null);

  // 20261212 타이머 상태 추가 -경빈
  // 20261213 일시정지한 시간은 할 일의 elapsedMs에 저장 (새로고침해도 남음)
  const [timer, setTimer] = useState(() => {
    const saved = loadTimer();
    return todos.some((todo) => todo.id === saved?.todoId && !todo.completed) ? saved : null;
  });
  const [now, setNow] = useState(Date.now);
  const [focusedTodoId, setFocusedTodoId] = useState(null);
  const [toast, setToast] = useState(null);

  // 할 일 하나의 지금까지 잰 시간 (진행 중이면 실시간)
  const getTodoElapsedMs = (todo) =>
    timer?.todoId === todo.id ? getElapsedMs(timer, now) : (todo.elapsedMs ?? 0);

  // 할 일 상태: 진행 중 / 일시정지 / 시작 전 / 완료
  const getTodoState = (todo) => {
    if (todo.completed) return 'done';
    if (timer?.todoId === todo.id && timer.startedAt !== null) return 'running';
    if (getTodoElapsedMs(todo) > 0) return 'paused';
    return 'idle';
  };

  useEffect(() => {
    localStorage.setItem("todos", JSON.stringify(todos));
  }, [todos]);



  // 20261204 경빈 id 리팩토링
  const addTodo = (todo) => {
    const newTodo = {
      ...todo,
      id: crypto.randomUUID(),
      completed: false,
      actualTime: null,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    setTodos((prevTodos) => [...prevTodos, newTodo]);
  };

  // 경빈id 리팩토링 20261204
  // 삭제를 id 기준으로 바꿈
  //const deleteTodo = (index) => {
  const deleteTodo = (todoId) => {
    setToast(null);
    //const newList = todos.filter((_, id) => index !== id);
    //setTodos(newList);
       // deleteTodo 안에서는 삭제 대상 todoId 사용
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
            ? reopenMeasuredTask(todo)
            : todo
        )
      );
      return;
    }
    // setSelectedTodoId(index);
    setSelectedTodoId(todoId);

    // 타이머 완료 모달에 측정 시간 넘기기.
    // 20261212 경빈
    const elapsedMs = timer?.todoId === todoId ? getElapsedMs(timer, Date.now()) : selectedTodo.elapsedMs;
    setPendingElapsedMs(isMeasuredDuration(elapsedMs) ? elapsedMs : 0);
    setIsModalOpen(true);
  };
  //  경빈 Id리팩토링 수정
  // 20261204 실제 시간 입력 후 완료 처리 바꿈

  const completeTodo = (actualTime) => {
    if (selectedTodoId === null) return;
    const completedAt = new Date().toISOString();
    setTodos((prevTodos) =>
      prevTodos.map((todo) =>
        todo.id === selectedTodoId
          ? completeMeasuredTask(todo, actualTime, pendingElapsedMs, completedAt)
          : todo
      )
    );
    if (timer?.todoId === selectedTodoId) setTimer(null);
    setToast(null);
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
  const tabTodos = listTab === 'done'
    ? filteredTodos.filter((todo) => todo.completed)
    : remainingTodos;
  const listTodos = [...tabTodos].reverse();

  if (listSort === 'status') {
    listTodos.sort((first, second) =>
      STATE_ORDER[getTodoState(first)] - STATE_ORDER[getTodoState(second)]
    );
  } else if (listSort === 'name') {
    listTodos.sort((first, second) => first.text.localeCompare(second.text, 'ko'));
  } else if (listSort === 'longest' || listSort === 'shortest') {
    const direction = listSort === 'shortest' ? 1 : -1;
    listTodos.sort((first, second) => {
      const firstTime = Number(first.estimatedTime);
      const secondTime = Number(second.estimatedTime);
      const firstValid = Number.isFinite(firstTime) && firstTime > 0;
      const secondValid = Number.isFinite(secondTime) && secondTime > 0;
      if (!firstValid || !secondValid) return Number(secondValid) - Number(firstValid);
      return direction * (firstTime - secondTime);
    });
  }
  const listLabel = listTab === 'done' ? '완료한' : '남은';

  // 목록 탭에 보여줄 개수
  const doneInFilterCount = filteredTodos.filter((todo) => todo.completed).length;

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

  const [pendingElapsedMs, setPendingElapsedMs] = useState(0);
  const measuredMinutes = Math.ceil(pendingElapsedMs / 60_000);
  const suggestedActualTime = measuredMinutes > 0 && measuredMinutes <= 999 ? String(measuredMinutes) : '';

  useEffect(() => {
    if (!timer || timer.startedAt === null) return;

    const intervalId = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(intervalId);
  }, [timer]);

  // 타이머를 저장해서 새로고침해도 이어지게
  useEffect(() => {
    if (timer) localStorage.setItem("timer", JSON.stringify(timer));
    else localStorage.removeItem("timer");
  }, [timer]);

  // 알림은 4초 뒤 자동으로 닫힘
  useEffect(() => {
    if (!toast) return;
    const timeoutId = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timeoutId);
  }, [toast]);

  // 멈춘 할 일의 경과 시간을 할 일 데이터에 저장
  const saveElapsed = (todoId, elapsedMs) => {
    setTodos((prevTodos) =>
      prevTodos.map((todo) =>
        todo.id === todoId && !todo.completed ? { ...todo, elapsedMs } : todo
      )
    );
  };

  // 시작 / 이어서: 한 번에 하나만 진행. 다른 일이 진행 중이면 자동 일시정지
  const startTimer = (todoId) => {
    if (timer?.todoId === todoId) {
      if (timer.startedAt === null) toggleTimerPause();
      return;
    }

    const startedAt = Date.now();
    const targetTodo = todos.find((todo) => todo.id === todoId);
    if (!targetTodo || targetTodo.completed) return;
    const targetElapsedMs = isMeasuredDuration(targetTodo.elapsedMs) ? targetTodo.elapsedMs : 0;
    setToast(null);

    if (timer) {
      const pausedMs = getElapsedMs(timer, startedAt);
      saveElapsed(timer.todoId, pausedMs);

      const pausedTodo = todos.find((todo) => todo.id === timer.todoId);
      if (timer.startedAt !== null && pausedTodo && !pausedTodo.completed) {
        const previousTimer = timer;
        setToast({
          message: `${pausedTodo.text} · ${formatElapsedShort(pausedMs)}에서 일시정지했어요`,
          onUndo: () => {
            // 실수로 눌렀으면 원래 일을 끊김 없이 다시 진행
            saveElapsed(todoId, targetElapsedMs);
            setFocusedTodoId(previousTimer.todoId);
            setNow(Date.now());
            setTimer(previousTimer);
          },
        });
      }
    }

    setNow(startedAt);
    setFocusedTodoId(todoId);
    setTimer({ todoId, startedAt, accumulatedMs: targetElapsedMs });
  };

  // 제목 클릭: 그 일을 "지금 하는 일"로 보기 (진행 중이던 일은 일시정지)
  const focusTodo = (todoId) => {
    if (timer?.todoId === todoId) return;
    setToast(null);

    const timeStamp = Date.now();

    if (timer) {
      saveElapsed(timer.todoId, getElapsedMs(timer, timeStamp));
    }

    const targetTodo = todos.find((todo) => todo.id === todoId);
    const savedMs = targetTodo?.elapsedMs ?? 0;

    setFocusedTodoId(todoId);
    setNow(timeStamp);
    setTimer(savedMs > 0 ? { todoId, startedAt: null, accumulatedMs: savedMs } : null);
  };

  const toggleTimerPause = () => {
    if (!timer) return;
    setToast(null);

    const timestamp = Date.now();
    setNow(timestamp);

    if (timer.startedAt === null) {
      setTimer({ ...timer, startedAt: timestamp });
    } else {
      const accumulatedMs = getElapsedMs(timer, timestamp);
      saveElapsed(timer.todoId, accumulatedMs);
      setTimer({ ...timer, startedAt: null, accumulatedMs });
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
          {/* 지금 하는 일 */}
          {/* 20261213 v3: 큰 타이머 + 아이콘 버튼 + 얇은 진행선 */}
          <section className="dashboard-card current-card">
            <div className="card-label">
              <span className="card-label-title">
                {activeTodo && timer.startedAt !== null && <i className="live-dot" aria-hidden="true" />}
                지금 하는 일
              </span>
              {currentTodo && <span>{currentTodo.category}</span>}
            </div>
            {currentTodo ? (
              <>
                <p className="current-title">{currentTodo.text}</p>
                <div className="current-row">
                  <div className="big-number">
                    {activeTodo ? clock : `${currentTodo.estimatedTime}분`}
                    <small>{activeTodo ? `/ 예상 ${currentTodo.estimatedTime}분` : '예상'}</small>
                  </div>
                  <div className="current-actions">
                    {activeTodo && (
                      <button type="button" className="btn-ghost" onClick={toggleTimerPause}>
                        <Icon name={timer.startedAt === null ? 'play' : 'pause'} />
                        {timer.startedAt === null ? '재개' : '일시정지'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-solid"
                      onClick={() => {
                        if (activeTodo) toggleTodo(currentTodo.id);
                        else startTimer(currentTodo.id);
                      }}
                    >
                      <Icon name={activeTodo ? 'check' : 'play'} />
                      {activeTodo ? '완료' : '시작'}
                    </button>
                  </div>
                </div>
                <div className="progress-track" aria-hidden="true">
                  <span style={{ width: `${plannedPercent}%` }} />
                  <span
                    className='progress-overtime'
                    style={{width: `${overtimePercent}%`}}
                    />
                </div>
                {activeTodo && estimatedSeconds > 0 && (
                  <div className="current-foot">
                    <span>
                      {overtimeSeconds > 0
                        ? `예상 시간 ${Math.ceil(overtimeSeconds / 60)}분 초과`
                        : remainingSeconds === 0
                          ? '예상 시간 도달'
                          : `예상까지 ${Math.ceil(remainingSeconds / 60)}분 남음`}
                    </span>
                    <span>{Math.round((elapsed / estimatedSeconds) * 100)}%</span>
                  </div>
                )}
              </>
            ) : (
              <p className="empty-message">할 일 목록에서 지금 할 일을 골라 주세요.</p>
            )}
          </section>

          {/* 전체 실제 소요 시간 */}
          <section className="dashboard-card savings-card">
            <div className="card-label">
              <span>전체 실제 소요 시간</span>
            </div>
            <div className="big-number">{formatMinutes(totalActualMinutes)}</div>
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
            <strong>새 할 일 추가</strong>
            <span className="add-icon" aria-hidden="true"><Icon name="plus" size={20} /></span>
          </button>

          {/* 할 일 목록 */}
          <section className="dashboard-card remaining-card">
            <div className="card-heading">
              <h2>할 일</h2>
              <div className="list-controls">
                <select aria-label="할 일 정렬" value={listSort} onChange={(event) => setListSort(event.target.value)}>
                  <option value="status">진행 상태순</option>
                  <option value="newest">최신 추가순</option>
                  <option value="name">가나다순</option>
                  <option value="longest">예상 시간 긴 순</option>
                  <option value="shortest">예상 시간 짧은 순</option>
                </select>
                <div className="list-tabs">
                  <button type="button" aria-pressed={listTab === 'remaining'} onClick={() => setListTab('remaining')}>남은 일 {remainingTodos.length}</button>
                  <button type="button" aria-pressed={listTab === 'done'} onClick={() => setListTab('done')}>완료 {doneInFilterCount}</button>
                </div>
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
                    onStart={startTimer}
                    onPause={toggleTimerPause}
                    timerState={getTodoState(todo)}
                    elapsedMs={getTodoElapsedMs(todo)}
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
          {/* 20261213 v3: 원형 그래프 대신 큰 숫자 + 10칸 막대 */}
          <section className="dashboard-card completion-card">
            <div className="card-label">
              <span>완료한 할 일</span>
              <b>{completedTodos.length} / {todos.length}</b>
            </div>
            <div className="big-number">{completionRate}%</div>
            <div className="completion-segments" aria-hidden="true">
              {Array.from({ length: 10 }, (_, index) => (
                <i key={index} className={index < Math.round(completionRate / 10) ? 'on' : ''} />
              ))}
            </div>
            <div className="completion-legend">
              <span>완료 <b>{completedTodos.length}</b></span>
              <span>남은 <b>{todos.length - completedTodos.length}</b></span>
            </div>
          </section>

          <WeeklyReview todos={todos} categories={categories} />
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
          todos={todos}
        />

        {/* 다른 일을 시작해서 자동 일시정지됐을 때 알림 */}
        {toast && (
          <div className="toast" role="status" key={toast.message}>
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => {
                toast.onUndo();
                setToast(null);
              }}
            >
              되돌리기
            </button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );

}

export default App;
