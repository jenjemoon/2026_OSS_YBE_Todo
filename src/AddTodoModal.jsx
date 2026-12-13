import { useEffect, useRef, useState } from 'react';
import { categoryColors } from './categoryColors';
import './AddTodoModal.css';

const MAX_ESTIMATED_MINUTES = 999;

const categories = [...categoryColors.keys()];

function AddTodoModal({ isOpen, onClose, onAdd, editingTodo }) {
  const isEditing = Boolean(editingTodo);
  const originalCategory = editingTodo?.category;
  const categoryOptions = 
    originalCategory && !categories.includes(originalCategory)
      ? [...categories, originalCategory]
      : categories;
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const minutesEditedRef = useRef(false);
  const estimateRequestRef = useRef(null);
  const [suggestedMinutes, setSuggestedMinutes] = useState(null);
  // 마지막으로 자동 요청한 제목 기억하는 변수
  const lastAutoEstimateTitleRef = useRef('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('기타');
  const [minutes, setMinutes] = useState('30');
  const [titleTouched, setTitleTouched] = useState(false);

  const [isEstimating, setIsEstimating] = useState(false);
  const [estimateReason, setEstimateReason] = useState('');
  const [estimateError, setEstimateError] = useState('');

  const cleanTitle = title.trim();
  const titleValid = cleanTitle.length >= 1 && cleanTitle.length <= 50;
  const time = Number(minutes);
  const timeValid = minutes.trim() !== '' && Number.isInteger(time) && time >= 1 && time <= MAX_ESTIMATED_MINUTES;
  const [subcategory, setSubcategory] = useState('');
  const [subcategorySuggestions, setSubcategorySuggestions] = useState([]);
  const subcategoryOptions = [...new Set([subcategory, ...subcategorySuggestions].filter(Boolean))];
  const selectedSubcategory = subcategory || (subcategoryOptions.length === 1 ? subcategoryOptions[0] : '');
  const needsSubcategory = category === '기타' && subcategoryOptions.length > 1 && !selectedSubcategory;
  const canSubmit = titleValid && timeValid && !needsSubcategory;
  const categoryEditedRef = useRef(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen) {
      if (dialog.open) dialog.close();
      return;
    }
    if (editingTodo) {
      setTitle(editingTodo.text ?? '');
      setCategory(editingTodo.category || '기타');
      setMinutes(String(editingTodo.estimatedTime ?? 30));
      setSubcategory(editingTodo.subcategory ?? '');
      setSubcategorySuggestions([]);
      categoryEditedRef.current = true;
      minutesEditedRef.current = true;
    }
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    titleRef.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [isOpen, editingTodo]);

  const clearEstimate = () => {
    estimateRequestRef.current?.abort();
    estimateRequestRef.current = null;
    setIsEstimating(false);
    setEstimateReason('');
    setEstimateError('');
    setSuggestedMinutes(null);
  }

  const close = () => {
    clearEstimate();
    lastAutoEstimateTitleRef.current='';
    minutesEditedRef.current = false;
    setTitle('');
    setCategory('기타');
    setMinutes('30');
    setTitleTouched(false);
    setSubcategory('');
    setSubcategorySuggestions([]);
    categoryEditedRef.current = false;
    onClose();
  };

  const stepTime = (amount) => {
    minutesEditedRef.current = true;
    const base = Number.isFinite(time) ? Math.round(time) : 1;
    setMinutes(String(Math.min(MAX_ESTIMATED_MINUTES, Math.max(1, base + amount))));
  };
  
  // 20261206 gemini api fetch 경빈

  const requestEstimate = async () => {
    if(!titleValid || estimateRequestRef.current) return;

    const controller = new AbortController();
    estimateRequestRef.current = controller;
    setIsEstimating(true);
    setEstimateReason('');
    setSuggestedMinutes(null);
    setEstimateError('');

    try{
      const response = await fetch('/api/estimate', {
        method: 'POST',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
        headers: {'Content-Type' : 'application/json'},
        body : JSON.stringify({task: cleanTitle}),     
    });
    if (!response.ok) {
      const { error, status } = await response.json().catch(() => ({}));
      if (estimateRequestRef.current === controller) {
        const detail = status && status !== 503 ? ` (Gemini HTTP ${status})` : '';
        setEstimateError(error ? `${error}${detail}` : 'AI 예상 시간을 가져오지 못했어요. 시간을 직접 입력해 주세요.');
      }
      return;
    }
    const { estimatedTime, reason, category: suggestedCategory,
            subcategory: suggestedSubcategory, subcategories,
    } = await response.json();
    if(estimateRequestRef.current !== controller) return;
     if (!Number.isInteger(estimatedTime) || estimatedTime < 1 || estimatedTime > MAX_ESTIMATED_MINUTES) {
        setEstimateError(`예상 시간이 1~${MAX_ESTIMATED_MINUTES}분 범위를 벗어났어요. 시간을 직접 입력해 주세요.`);
        return;
      }
      setSuggestedMinutes(estimatedTime);
      if (!minutesEditedRef.current) {
          setMinutes(String(estimatedTime));
      }
      if (!categoryEditedRef.current && categories.includes(suggestedCategory)) {
        setCategory(suggestedCategory);
      }
      const candidates = Array.isArray(subcategories) ? subcategories : [suggestedSubcategory];
      setSubcategorySuggestions(suggestedCategory === '기타'
        ? candidates.filter((value) => typeof value === 'string' && value.trim()).map((value) => value.trim())
        : []);
    setEstimateReason(typeof reason === 'string' ? reason : '');
  }catch {
    if (estimateRequestRef.current !== controller) return;
    setEstimateError('AI 예상 시간을 가져오지 못했어요. 시간을 직접 입력해주세요.');

  } finally {
    if (estimateRequestRef.current === controller) {
      estimateRequestRef.current = null;
      setIsEstimating(false);
    }
    
  }
  };

  const submit = (event) => {
    event.preventDefault();
    setTitleTouched(true);
    if (!canSubmit) return;
    onAdd({ text: cleanTitle, category,subcategory:category ==='기타' ? selectedSubcategory : '',
       estimatedTime: time });
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="add-todo-modal"
      aria-labelledby="add-todo-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      
    >
      <header className="add-todo-modal__header">
        <h2 id="add-todo-title">{isEditing ? '할 일 수정' : '새 할 일'}</h2>
        <button type="button" className="add-todo-modal__close" aria-label="할 일 창 닫기" onClick={close}>×</button>
      </header>

      <form
        className="add-todo-modal__form"
        onSubmit={submit}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) {
            return;
          }

          const field = event.target;
          if (field.tagName === 'INPUT' && (field.type === 'text' || field.type === 'number')) {
            event.preventDefault();
          }

          if (field === titleRef.current && !event.repeat) {
            setTitleTouched(true);
            if (!titleValid || estimateRequestRef.current) return;

            lastAutoEstimateTitleRef.current = cleanTitle;
            void requestEstimate();
          }
        }}
        noValidate
      >
        <div className="add-todo-modal__field">
          <label htmlFor="new-todo-text">무엇을 할까요?</label>
          <input
            ref={titleRef} id="new-todo-text" className="add-todo-modal__title"
            value={title} placeholder="할 일을 입력하세요" maxLength={50}
            onChange={(event) => {
              clearEstimate();
              const nextTitle = event.target.value;
              if (nextTitle.trim() !== cleanTitle) {
                lastAutoEstimateTitleRef.current = '';
                if (!isEditing) setSubcategory('');
                setSubcategorySuggestions([]);
              }
              setTitle(nextTitle);
              setTitleTouched(false);
            }}
            onBlur={() => {
              
              if(
                !titleValid ||
                (isEditing && cleanTitle === editingTodo.text?.trim()) ||
                estimateRequestRef.current ||
                lastAutoEstimateTitleRef.current === cleanTitle
              ) return;

              lastAutoEstimateTitleRef.current = cleanTitle;
              void requestEstimate();
            } }
            aria-invalid={titleTouched && !titleValid}
            aria-describedby={titleTouched && !titleValid ? 'new-todo-title-error' : undefined}
          />
          {titleTouched && !titleValid && <p id="new-todo-title-error" className="add-todo-modal__error" role="alert">할 일을 입력해 주세요.</p>}
        </div>

        <fieldset className="add-todo-modal__categories">
          <legend>카테고리</legend>
          <div className="add-todo-modal__category-grid">
            {categoryOptions.map((name) => (
              <label key={name} className="add-todo-modal__category" style={{ '--category-color': categoryColors.get(name) }}>
                <input type="radio" name="new-todo-category" value={name} checked={category === name} 
                  onChange={() => {
                    categoryEditedRef.current = true;
                    setCategory(name);
                  }}
                />
                <span><i aria-hidden="true" />{name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {category === '기타' && subcategoryOptions.length > 0 && (
          <div className="add-todo-modal__subcategory">
            <span>{needsSubcategory ? '소분류를 선택하세요' : '소분류'}</span>
            {subcategoryOptions.length === 1 ? (
              <strong className="add-todo-modal__subcategory-value">{selectedSubcategory}</strong>
            ) : subcategoryOptions.map((option) => (
              <button
                key={option}
                type="button"
                className="add-todo-modal__subcategory-chip"
                aria-pressed={selectedSubcategory === option}
                onClick={() => setSubcategory(option)}
              >
                {option}
              </button>
            ))}
          </div>
        )}
        <div className="add-todo-modal__field">
          <label htmlFor="new-todo-minutes">예상 시간</label>
          
            <div className="add-todo-modal__stepper">
            <button type="button" aria-label="예상 시간 5분 줄이기" onClick={() => stepTime(-5)} disabled={timeValid && time === 1}>−</button>
            <div className={`add-todo-modal__time ${!timeValid ? 'is-invalid' : ''}`}>
              <input id="new-todo-minutes" type="number" min="1" max={MAX_ESTIMATED_MINUTES} step="1" value={minutes}
                onChange={(event) => {
                  minutesEditedRef.current = true;
                  setMinutes(event.target.value);
                }}               
                aria-describedby={!timeValid ? 'new-todo-time-error' : undefined} />
              <span>분</span>
            </div>
            <button type="button" aria-label="예상 시간 5분 늘리기" onClick={() => stepTime(5)} disabled={timeValid && time === MAX_ESTIMATED_MINUTES}>+</button>
          </div>
          {!timeValid && <p id="new-todo-time-error" className="add-todo-modal__error" role="alert">ⓘ 예상 시간은 1~{MAX_ESTIMATED_MINUTES}분 사이의 정수로 입력해 주세요.</p>}
                    <div className="add-todo-modal__estimate">
            {isEstimating && <p role="status">AI 예상 시간 계산 중…</p>}

            {suggestedMinutes !== null && (
              time === suggestedMinutes ? (
                <p role="status">✦ AI 추천 {suggestedMinutes}분</p>
              ) : (
                <button
                  type="button"
                  className="add-todo-modal__estimate-action"
                  onClick={() => {
                    minutesEditedRef.current = true;
                    setMinutes(String(suggestedMinutes));
                  }}
                >
                  ✦ AI 추천 {suggestedMinutes}분 적용
                </button>
              )
            )}

            {estimateReason && (
              <p className="add-todo-modal__estimate-reason">{estimateReason}</p>
            )}

            {estimateError && <p role="alert">{estimateError}</p>}

            {!isEstimating && suggestedMinutes === null && titleValid && (
              <button
                type="button"
                className="add-todo-modal__estimate-action"
                onClick={requestEstimate}
              >
                {estimateError ? '다시 시도' : '✦ AI 추천 받기'}
              </button>
            )}
          </div>
        </div>

        <button type="submit" className="add-todo-modal__submit" aria-disabled={!canSubmit}>{isEditing ? '저장하기' : '추가하기'}</button>
      </form>
    </dialog>
  );
}

export default AddTodoModal;
