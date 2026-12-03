import { useState } from 'react';

function TimeInputModal({ isOpen, onClose, onComplete }) {
  const [actualTime, setActualTime] = useState('');

  const submit = (e) => {
    e.preventDefault();

    if (actualTime === '' || Number(actualTime) <= 0) {
      return;
    }

    onComplete(Number(actualTime));
    setActualTime('');
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="modal">
      <form onSubmit={submit}>
        <h3>Actual time </h3>
        <input
          type="number"
          min="1"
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