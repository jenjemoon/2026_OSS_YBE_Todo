import { useEffect, useRef, useState } from 'react';
import './AddTodoModal.css';

const categoryColors = {
  '일반': '#898b92',
  '과제': '#4055ff',
  '공부': '#8539f5',
  '운동': '#12a34a',
  '기타': '#898b92',
};

function EditTodoModal({ isOpen, onClose, onSave, todo, categories }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('기타');
  const [estimatedTime, setEstimatedTime] = useState('30');
  const [actualTime, setActualTime] = useState('');

  // 수정할 Todo의 기존 정보를 입력창에 표시
  useEffect(() => {
    if (isOpen && todo) {
      setTitle(todo.text);
      setCategory(todo.category);
      setEstimatedTime(String(todo.estimatedTime));
      setActualTime(todo.actualTime == null ? '' : String(todo.actualTime));
    }
  }, [isOpen, todo]);

  // 모달 열기 및 닫기
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!isOpen) {
      if (dialog.open) dialog.close();
      return;
    }

    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    if (!dialog.open) dialog.showModal();

    titleRef.current?.focus();
    document.body.style.overflow = 'hidden';

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [isOpen]);

  const cleanTitle = title.trim();

  const titleValid = cleanTitle.length >= 1 && cleanTitle.length <= 50;

  const estimated = Number(estimatedTime);
  const estimatedValid =
    estimatedTime.trim() !== '' &&
    Number.isInteger(estimated) &&
    estimated >= 1 &&
    estimated <= 100;

  const actual = Number(actualTime);
  const actualValid =
    actualTime.trim() === '' ||
    (Number.isInteger(actual) && actual >= 1);

  const canSubmit = titleValid && estimatedValid && actualValid;

  // 예상 시간 조절
  const stepTime = (amount) => {
    const base = Number.isFinite(estimated) ? Math.round(estimated) : 1;
    setEstimatedTime(String(Math.min(100, Math.max(1, base + amount))));
  };

  // 수정 내용 저장
  const submit = (event) => {
    event.preventDefault();

    if (!canSubmit) return;

    onSave({
      text: cleanTitle,
      category,
      estimatedTime: estimated,
      actualTime: actualTime.trim() === '' ? null : actual
    });

    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="add-todo-modal"
      aria-labelledby="edit-todo-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;

        const rect = event.currentTarget.getBoundingClientRect();

        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          onClose();
        }
      }}
    >
      <header className="add-todo-modal__header">
        <h2 id="edit-todo-title">할 일 수정</h2>

        <button
          type="button"
          className="add-todo-modal__close"
          aria-label="수정 창 닫기"
          onClick={onClose}
        >
          ×
        </button>
      </header>

      <form
        className="add-todo-modal__form"
        onSubmit={submit}
        noValidate
      >
        {/* 할 일 내용 */}
        <div className="add-todo-modal__field">
          <label htmlFor="edit-todo-text">할 일 내용</label>

          <input
            ref={titleRef}
            id="edit-todo-text"
            className="add-todo-modal__title"
            value={title}
            maxLength={50}
            onChange={(event) => setTitle(event.target.value)}
          />

          {!titleValid && (
            <p className="add-todo-modal__error">
              할 일은 1~50자 사이로 입력해 주세요.
            </p>
          )}
        </div>

        {/* 카테고리 */}
        <fieldset className="add-todo-modal__categories">
          <legend>카테고리</legend>

          <div className="add-todo-modal__category-grid">
            {categories.map((item) => (
              <label
                key={item}
                className="add-todo-modal__category"
                style={{
                  '--category-color': categoryColors[item] || '#898b92'
                }}
              >
                <input
                  type="radio"
                  name="edit-todo-category"
                  value={item}
                  checked={category === item}
                  onChange={() => setCategory(item)}
                />

                <span>
                  <i aria-hidden="true" />
                  {item}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* 예상 시간 */}
        <div className="add-todo-modal__field">
          <label htmlFor="edit-todo-estimated">예상 시간</label>

          <div className="add-todo-modal__stepper">
            <button
              type="button"
              onClick={() => stepTime(-5)}
              disabled={estimatedValid && estimated === 1}
            >
              −
            </button>

            <div className={`add-todo-modal__time ${!estimatedValid ? 'is-invalid' : ''}`}>
              <input
                id="edit-todo-estimated"
                type="number"
                min="1"
                max="100"
                step="1"
                value={estimatedTime}
                onChange={(event) => setEstimatedTime(event.target.value)}
              />
              <span>분</span>
            </div>

            <button
              type="button"
              onClick={() => stepTime(5)}
              disabled={estimatedValid && estimated === 100}
            >
              +
            </button>
          </div>

          {!estimatedValid && (
            <p className="add-todo-modal__error">
              예상 시간은 1~100분 사이의 정수로 입력해 주세요.
            </p>
          )}
        </div>

      
      {/* 실제 시간: 완료된 Todo에서만 표시 */}
{todo?.completed && (
  <div className="add-todo-modal__field">
    <label htmlFor="edit-todo-actual">실제 소요 시간</label>

    <div className={`add-todo-modal__time ${!actualValid ? 'is-invalid' : ''}`}>
      <input
        id="edit-todo-actual"
        type="number"
        min="1"
        step="1"
        value={actualTime}
        onChange={(event) => setActualTime(event.target.value)}
      />
      <span>분</span>
    </div>

    {!actualValid && (
      <p className="add-todo-modal__error">
        실제 시간은 1 이상의 정수로 입력해 주세요.
      </p>
    )}
  </div>
)}



        <button
          type="submit"
          className="add-todo-modal__submit"
          aria-disabled={!canSubmit}
        >
          수정 완료
        </button>
      </form>
    </dialog>
  );
}

export default EditTodoModal;