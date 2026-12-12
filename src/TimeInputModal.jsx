import { useState } from 'react';
import './TimeInputModal.css';
import { useEffect } from 'react';
function TimeInputModal({ isOpen, onClose, onComplete, todo , initialActualTime = ''}) {
  const [actualTime, setActualTime] = useState('');
  useEffect(() => {
      if (isOpen) setActualTime(initialActualTime);
    }, [isOpen, initialActualTime]);

  const estimatedMinutes = Number(todo?.estimatedTime);
  const actualMinutes = Number(actualTime);
  const canCompare = 
    Number.isInteger(estimatedMinutes) && 
    estimatedMinutes > 0 &&
    Number.isInteger(actualMinutes) && 
    actualMinutes >= 1 &&
    actualMinutes <= 999;

    const difference = actualMinutes - estimatedMinutes;
    const longestTime = Math.max(estimatedMinutes, actualMinutes);

    const comparisonText = 
    difference > 0
    ? `${difference}분 초과`
    : difference < 0
      ? `${Math.abs(difference)}분 단축`
      : '예상과 동일';

  const submit = (e) => {
    e.preventDefault();

    const time = Number(actualTime);

    if (!Number.isInteger(time) || time < 1 || time > 999) {
      return;
    }

    onComplete(time);
    setActualTime('');
  };

  if (!isOpen) {
    return null;
  }

  // 20261207 경빈 
  // 모달 ui 수정
  return (
    <div className="time-modal-overlay">
      <form className="time-modal-content" onSubmit={submit}>
        <h3>{todo?.text ? `${todo.text}, 끝났어요!` : '할 일을 끝냈어요!'}</h3>
        <p className='time-modal-description'>실제로 얼마나 걸렸나요?</p>

        <label htmlFor='actual-time'>실제 소요 시간</label>
        <div className='time-modal-input'>
          <input
            id='actual-time'
            type="number"
            min="1"
            max="999"
            step="1"
            value={actualTime}
            onChange={(event) => setActualTime(event.target.value)}
            aria-describedby="actual-time-hint"
            required
            />
            <span>분</span>
        </div>
        <p id='actual-time-hint'>1분~999분 사이로 입력해 주세요.</p>
        {canCompare && (
          <section className="time-modal-comparison" aria-label="예상 시간과 실제 시간 비교">
            <div className="time-modal-comparison-row">
              <span>예상</span>
              <div className="time-modal-track" aria-hidden="true">
                <div style={{ width: `${(estimatedMinutes / longestTime) * 100}%` }} />
              </div>
              <strong>{estimatedMinutes}분</strong>
            </div>

            <div className="time-modal-comparison-row time-modal-comparison-row--actual">
              <span>실제</span>
              <div className="time-modal-track" aria-hidden="true">
                <div style={{ width: `${(actualMinutes / longestTime) * 100}%` }} />
              </div>
              <strong>{actualMinutes}분</strong>
            </div>

            <p className="time-modal-comparison-result">{comparisonText}</p>
          </section>
        )}
        <div className='time-modal-actions'>
          <button type="button" onClick={() => {
            setActualTime('');
            onClose();
          }}>
            취소
          </button>
        <button type="submit">기록 저장</button>
        </div>
  
      </form>
    </div>
  );
}

export default TimeInputModal;