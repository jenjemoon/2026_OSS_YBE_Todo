import { useState } from 'react';
import './CategoryStats.css';
import { categoryColors } from './categoryColors';

function CategoryStats({ todos, categories }) {
  const [sortOrder, setSortOrder] = useState('most');
  // 완료된 할 일의 실제 소요 시간을 카테고리별로 합산합니다.
  const categoryStats = categories.map((category) => {
    const categoryTodos = todos.filter((todo) =>
      todo.category === category &&
      todo.completed &&
      todo.actualTime != null &&
      Number.isFinite(Number(todo.actualTime))
    );

    const comparable = categoryTodos.filter((todo) =>
      Number.isFinite(Number(todo.estimatedTime)) && Number(todo.estimatedTime) > 0
    );
    return {
      category,
      count: categoryTodos.length,
      totalTime: categoryTodos.reduce((sum, todo) => sum + Number(todo.actualTime), 0),
      difference: comparable.length > 0
        ? comparable.reduce((sum, todo) => sum + Number(todo.actualTime) - Number(todo.estimatedTime), 0)
        : null,
    };
  }).filter((stat) => stat.count > 0);

  categoryStats.sort((first, second) => {
    const alphabetical = first.category.localeCompare(second.category, 'ko');
    if (sortOrder === 'name') return alphabetical;
    const difference = first.totalTime - second.totalTime;
    return (sortOrder === 'least' ? difference : -difference) || alphabetical;
  });

  const totalTime = categoryStats.reduce((sum, stat) => sum + stat.totalTime, 0);
  const maxTime = Math.max(...categoryStats.map((stat) => stat.totalTime), 1);

  return (
    <section className="dashboard-card category-stats">
      <div className="card-heading">
        <h2>카테고리별 시간 분석</h2>
        <div className="category-stats-controls">
          <span className="category-total">총 {totalTime}분</span>
          {categoryStats.length > 1 && (
            <select
              aria-label="카테고리별 시간 정렬"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            >
              <option value="most">시간 많은 순</option>
              <option value="least">시간 적은 순</option>
              <option value="name">가나다순</option>
            </select>
          )}
        </div>
      </div>

      {categoryStats.length === 0 ? (
        <p className="stats-empty">완료한 할 일의 실제 시간이 쌓이면 카테고리별 분석 결과가 표시됩니다.</p>
      ) : (
        <div className="stats-list">
          {categoryStats.map((stat) => {
            const percentage = totalTime > 0 ? Math.round((stat.totalTime / totalTime) * 100) : 0;
            const color = categoryColors.get(stat.category);
            const barWidth = (stat.totalTime / maxTime) * 100;

            return (
              <div className="stats-row" key={stat.category}>
                <div className="stats-row-heading">
                  <span className="stats-category-dot" style={{ background: color }} />
                  <strong>{stat.category}</strong>
                  <span className="stats-time">{stat.totalTime}분</span>
                  <span className="stats-percentage">{percentage}%</span>
                  {stat.difference !== null && (
                    <span
                      className={`stats-difference ${stat.difference > 0 ? 'over' : stat.difference < 0 ? 'under' : ''}`}
                      aria-label={stat.difference === 0 ? '계획대로' : `${Math.abs(stat.difference)}분 ${stat.difference > 0 ? '초과' : '단축'}`}
                    >
                      {stat.difference === 0 ? '계획대로' : `${stat.difference > 0 ? '+' : ''}${stat.difference}분`}
                    </span>
                  )}
                </div>
                <div className="stats-track">
                  <span
                    className="stats-fill"
                    style={{ width: `${barWidth}%`, background: color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default CategoryStats;
