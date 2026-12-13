import { useState } from 'react';
import './Timecomparison.css';

const previewCount = 3;

function signed(value) {
  return value > 0 ? `+${value}` : String(value);
}

function TimeComparison({ todos }) {
  const [showAll, setShowAll] = useState(false);

  const comparisons = todos.filter((todo) =>
    todo.completed &&
    Number.isFinite(Number(todo.estimatedTime)) &&
    Number(todo.estimatedTime) > 0 &&
    todo.actualTime != null &&
    Number.isFinite(Number(todo.actualTime))
  ).map((todo) => {
    const estimated = Number(todo.estimatedTime);
    const actual = Number(todo.actualTime);
    const difference = actual - estimated;
    const percent = (difference / estimated) * 100;
    const status = difference > 0 ? 'over' : difference < 0 ? 'under' : 'same';
    return { ...todo, estimated, actual, difference, percent, status };
  }).sort((first, second) => Math.abs(second.percent) - Math.abs(first.percent));

  const totals = comparisons.reduce((result, item) => ({
    estimated: result.estimated + item.estimated,
    actual: result.actual + item.actual,
    error: result.error + Math.abs(item.percent),
    over: result.over + Number(item.status === 'over'),
    under: result.under + Number(item.status === 'under'),
  }), { estimated: 0, actual: 0, error: 0, over: 0, under: 0 });

  const totalDifference = totals.actual - totals.estimated;
  const scale = Math.max(100, ...comparisons.map((item) => Math.abs(item.percent)));
  const visible = showAll ? comparisons : comparisons.slice(0, previewCount);

  return (
    <section className="dashboard-card time-comparison-card">
      <div className="card-heading">
        <h2>예상 시간 vs 실제 시간</h2>
        {comparisons.length > 0 && <span className="comparison-meta">오차율 기준 정렬</span>}
      </div>

      {comparisons.length === 0 ? (
        <p className="comparison-empty">
          할 일을 완료하고 실제 소요 시간을 기록하면 비교 결과가 표시됩니다.
        </p>
      ) : (
        <>
          <div className="comparison-summary">
            <div className="comparison-total">
              <strong className={totalDifference > 0 ? 'over' : totalDifference < 0 ? 'under' : ''}>
                {signed(totalDifference)}분
              </strong>
              <span>전체 차이</span>
            </div>
            <div className="comparison-summary-details">
              <p>예상 <b>{totals.estimated}분</b> → 실제 <b>{totals.actual}분</b> · 평균 오차 <b>{Math.round(totals.error / comparisons.length)}%</b></p>
              <div className="comparison-counts">
                <span className="over">초과 {totals.over}개</span>
                <span className="under">단축 {totals.under}개</span>
              </div>
            </div>
          </div>

          <ul className="comparison-list" id="time-comparison-list">
            {visible.map((item) => (
              <li className="comparison-row" key={item.id}>
                <div className="comparison-task">
                  <strong>{item.text}</strong>
                  <span>{item.category} · {item.estimated}분 → {item.actual}분</span>
                </div>
                <div className="comparison-track" aria-hidden="true">
                  <span
                    className={`comparison-bar ${item.status}`}
                    style={{ width: `${(Math.abs(item.percent) / scale) * 50}%` }}
                  />
                </div>
                <div className={`comparison-result ${item.status}`}>
                  <strong>{signed(Math.round(item.percent))}%</strong>
                  <span>{signed(item.difference)}분</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="comparison-axis">
            <div>
              <span>← 빨리 끝남</span>
              <strong>계획대로</strong>
              <span>늦게 끝남 →</span>
            </div>
          </div>
          {comparisons.length > previewCount && (
            <div className="comparison-footer">
              <button type="button" aria-controls="time-comparison-list" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
                {showAll ? '접기' : `전체 ${comparisons.length}개 보기`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default TimeComparison;
