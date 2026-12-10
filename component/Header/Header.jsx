import React from 'react'
import './Header.css'
import { categoryColors } from '../../src/categoryColors'

function Header({ todos = [], selectedCategory, onSelectCategory }) {

  // 22400330 백예원 - header / 요일, 카테고리
  const today = new Date();

  const formattedDate = today.toLocaleDateString('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });

  // 고정 카테고리
  const categories = [...categoryColors.keys()];

  const totalCount = todos.length;

  return (
    <header className="dashboard-header">

      {/* 왼쪽 */}
      <div className="header-left">
        <h1 id="brand-name">Y:BE</h1>

        <div className="header-date">
          {formattedDate}
        </div>
      </div>

      {/* 오른쪽 */}
      <div className="header-stats">

        {/* 전체 Todo */}
        <div
          className={`stat-item ${selectedCategory === '전체' ? 'total' : ''}`}
          onClick={() => onSelectCategory('전체')}
        >
          전체 {totalCount}
        </div>

        {/* 카테고리별 Todo */}
        {categories.map((category) => {
          const count = todos.filter(
            (todo) => todo.category === category
          ).length;

          return (
            <div
              className={`stat-item ${selectedCategory === category ? 'total' : ''}`}
              key={category}
              onClick={() => onSelectCategory(category)}
            >
              {category} {count}
            </div>
          );
        })}

      </div>
    </header>
  );
}



export default Header;