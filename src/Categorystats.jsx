import React from 'react';
import './CategoryStats.css';

function CategoryStats({ todos, categories }) {

  // 완료된 Todo만 통계에 사용
  const completedTodos = todos.filter(
    (todo) => todo.completed && todo.actualTime != null
  );

  // 카테고리별 통계 계산
  const categoryStats = categories.map((category) => {
    const categoryTodos = completedTodos.filter(
      (todo) => todo.category === category
    );

    if (categoryTodos.length === 0) {
      return null;
    }

    // 카테고리별 전체 오차 계산
    const totalError = categoryTodos.reduce(
      (sum, todo) => sum + (Number(todo.actualTime) - Number(todo.estimatedTime)), 0
    );

    return {
      category,
      averageError: totalError / categoryTodos.length
    };
  }).filter((stat) => stat !== null);

  return (
    <section className="category-stats">
      <h2>카테고리별 시간 분석</h2>

      {categoryStats.length === 0 ? (
        <p className="stats-empty">
          완료된 할 일이 아직 없습니다.
        </p>
      ) : (
        <div className="stats-list">
          {categoryStats.map((stat) => (
            <div
              className={`stats-card ${
                stat.averageError > 0 ? 'over' :
                  stat.averageError < 0 ? 'under' : 'same'
              }`}
              key={stat.category}
            >

              <h3>{stat.category}</h3>

              <div className="stats-error">
                <span>평균 오차</span>
                <strong>
                  {stat.averageError > 0 ? '+' : ''}
                  {Math.round(stat.averageError)}분
                </strong>
              </div>

            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default CategoryStats;