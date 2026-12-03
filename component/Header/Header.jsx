import React from 'react'
import './Header.css'

function Header({ todos = [] }) {

  // 22400330 백예원 - header / 요일, 카테고리
  const today = new Date();

  const formattedDate = today.toLocaleDateString('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });

  const categories = ['과제', '공부', '운동', '기타'];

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
{/* 
      <div className="header-center">
        <a
          href="https://github.com/jenjemoon/react-todo.git"
          target="_blank"
          rel="noopener noreferrer"
          className="navbar-item"
        >
          Github
        </a>
      </div> */}

      {/* 오른쪽 */}
      <div className="header-stats">

        <div className="stat-item total">
          전체 {totalCount}
        </div>

        {categories.map((category) => {
          const count = todos.filter(
            (todo) => todo.category === category
          ).length;

          return (
            <div className="stat-item" key={category}>
              {category} {count}
            </div>
          );
        })}

      </div>
    </header>
  );
}

export default Header


// header 추가 사항 : 
// 카테고리별 해야할 일 숫자 나열 / + 오늘 무슨 요일인지? 날짜가 더 나으것같기더,,,

