import React from 'react';
import './CategoryStats.css';

function CategoryStats({ todos, categories }) {
  // 완료된 할 일의 실제 소요 시간을 카테고리별로 합산
  const categoryStats = categories.map((category) => {
    const categoryTodos = todos.filter(
      (todo) => todo.category === category && todo.completed && todo.actualTime != null
    );

    return {
      category,
      totalTime: categoryTodos.reduce(
        (sum, todo) => sum + Number(todo.actualTime), 0
      )
    };
  }).filter((stat) => stat.totalTime > 0);

  const totalTime = categoryStats.reduce((sum, stat) => sum + stat.totalTime, 0);

  return (
    <section className="dashboard-card category-stats">
      <div className="card-heading">
        <h2><span className="heading-icon">▥</span> 카테고리별 시간 분석</h2>
        <span className="card-arrow">›</span>
      </div>

      {categoryStats.length === 0 ? (
        <p className="stats-empty">완료한 할 일의 시간이 쌓이면 분석 결과가 표시됩니다.</p>
      ) : (
        <div className="stats-chart">
          {categoryStats.map((stat) => {
            const percentage = Math.round((stat.totalTime / totalTime) * 100);
            return (
              <div className="stats-column" key={stat.category}>
                <div className="stats-bar-area">
                  <span
                    className="stats-bar"
                    style={{ height: `${Math.max(12, percentage)}%` }}
                    title={`${stat.totalTime}분`}
                  />
                </div>
                <strong>{stat.category}</strong>
                <span>{percentage}%</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default CategoryStats;
