import { useState } from 'react';
import './TimeInputModal.css';

function TimeInputModal({ isOpen, onClose, onComplete }) {
  const [actualTime, setActualTime] = useState('');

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

  return (
    <div className="time-modal-overlay">
      <form className="time-modal-content" onSubmit={submit}>
        <h3>Actual time </h3>
        <input
          type="number"
          min="1"
          max="999"
          step="1"
          value={actualTime}
          onChange={(e) => setActualTime(e.target.value)}
          placeholder="Actual Time (m)"
        />
        <button type="submit">Complete</button>
        <button type="button" onClick={() => {
          setActualTime('');
          onClose();
        }}>
          Cancel
        </button>
      </form>
    </div>
  );
}

export default TimeInputModal;