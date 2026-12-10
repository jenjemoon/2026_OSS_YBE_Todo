import React from 'react';
import './TimeComparison.css';

function TimeComparison({ todos }) {
  // 실제 소요 시간이 기록된 완료 항목만 비교합니다.
  const completedTodos = todos.filter((todo) =>
    todo.completed &&
    Number.isFinite(Number(todo.estimatedTime)) &&
    Number(todo.estimatedTime) > 0 &&
    todo.actualTime != null &&
    Number.isFinite(Number(todo.actualTime))
  );

  if (completedTodos.length === 0) {
    return (
      <section className="dashboard-card time-comparison-card">
        <div className="card-heading">
          <h2>예상 시간 vs 실제 시간</h2>
        </div>
        <p className="comparison-empty">
          할 일을 완료하고 실제 소요 시간을 기록하면 비교 결과가 표시됩니다.
        </p>
      </section>
    );
  }

  return (
    <section className="dashboard-card time-comparison-card">
      <div className="card-heading">
        <h2>예상 시간 vs 실제 시간</h2>
        <span className="comparison-count">완료 {completedTodos.length}개</span>
      </div>

      <div className="comparison-legend">
        <span><i className="expected-dot" /> 예상</span>
        <span><i className="actual-dot" /> 실제</span>
      </div>

      <div className="comparison-list">
        {completedTodos.map((todo) => {
          const estimated = Number(todo.estimatedTime);
          const actual = Number(todo.actualTime);
          const maxTime = Math.max(estimated, actual, 1);
          const difference = actual - estimated;
          const status = difference > 0 ? 'over' : difference < 0 ? 'under' : 'same';

          return (
            <article className="comparison-item" key={todo.id}>
              <div className="comparison-item-heading">
                <strong title={todo.text}>{todo.text}</strong>
                <span className={`comparison-difference ${status}`}>
                  {difference > 0 ? '+' : ''}{difference}분
                  {status === 'over' ? ' 초과' : status === 'under' ? ' 단축' : ' 동일'}
                </span>
              </div>

              <div className="comparison-bars">
                <div className="comparison-bar-row">
                  <span>예상</span>
                  <div className="comparison-track">
                    <i
                      className="expected-bar"
                      style={{ width: `${(estimated / maxTime) * 100}%` }}
                    />
                  </div>
                  <b>{estimated}분</b>
                </div>

                <div className="comparison-bar-row">
                  <span>실제</span>
                  <div className="comparison-track">
                    <i
                      className="actual-bar"
                      style={{ width: `${(actual / maxTime) * 100}%` }}
                    />
                  </div>
                  <b>{actual}분</b>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default TimeComparison;