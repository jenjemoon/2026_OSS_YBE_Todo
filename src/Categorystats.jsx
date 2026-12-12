import React from 'react';
import './CategoryStats.css';
import { categoryColors } from './categoryColors';

function CategoryStats({ todos, categories }) {
  // 완료된 할 일의 실제 소요 시간을 카테고리별로 합산합니다.
  const categoryStats = categories.map((category) => {
    const categoryTodos = todos.filter((todo) =>
      todo.category === category &&
      todo.completed &&
      todo.actualTime != null &&
      Number.isFinite(Number(todo.actualTime))
    );

    return {
      category,
      totalTime: categoryTodos.reduce(
        (sum, todo) => sum + Number(todo.actualTime), 0
      )
    };
  }).filter((stat) => stat.totalTime > 0);

  const totalTime = categoryStats.reduce((sum, stat) => sum + stat.totalTime, 0);
  const maxTime = Math.max(...categoryStats.map((stat) => stat.totalTime), 1);

  return (
    <section className="dashboard-card category-stats">
      <div className="card-heading">
        <h2>카테고리별 시간 분석</h2>
        <span className="category-total">총 {totalTime}분</span>
      </div>

      {categoryStats.length === 0 ? (
        <p className="stats-empty">완료한 할 일의 실제 시간이 쌓이면 카테고리별 분석 결과가 표시됩니다.</p>
      ) : (
        <div className="stats-list">
          {categoryStats.map((stat) => {
            const percentage = Math.round((stat.totalTime / totalTime) * 100);
            const color = categoryColors.get(stat.category);
            const barWidth = (stat.totalTime / maxTime) * 100;

            return (
              <div className="stats-row" key={stat.category}>
                <div className="stats-row-heading">
                  <span className="stats-category-dot" style={{ background: color }} />
                  <strong>{stat.category}</strong>
                  <span className="stats-time">{stat.totalTime}분</span>
                  <span className="stats-percentage">{percentage}%</span>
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
