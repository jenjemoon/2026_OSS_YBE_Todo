import React, { useEffect, useState } from 'react'
import './Header.css'
import { categoryColors } from '../../src/categoryColors'

function Header({ todos = [], selectedCategory, onSelectCategory }) {

  // 22400330 백예원 - header / 요일, 카테고리
  // 20261213 날짜 옆에 지금 시각 표시 (10초마다 확인, 자정이 지나면 날짜도 바뀜)
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const intervalId = setInterval(() => setToday(new Date()), 10_000);
    return () => clearInterval(intervalId);
  }, []);

  // "오후 6:12" → 콜론만 따로 깜빡이게 나눔
  const [clockHour, clockMinute] = today
    .toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })
    .split(':');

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
        {/* 로고: Y는 시곗바늘, 콜론은 깜빡이는 시계 점, B 아래 칸에 작은 바늘 */}
        <h1 id="brand-name">
          <span className="visually-hidden">Y:BE</span>
          <svg
            className="brand-logo"
            viewBox="20 40 390 190"
            aria-hidden="true"
            focusable="false"
          >
            <g
              fill="none"
              stroke="currentColor"
              strokeWidth="20"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Y: 시침과 분침 */}
              <path d="M80 130 L48 80" />
              <path d="M80 130 L124 62" />
              {/* B */}
              <path d="M205 62 V205" />
              <path d="M205 62 H243 A30 30 0 0 1 243 122 H205" />
              <path d="M205 122 H250 A41.5 41.5 0 0 1 250 205 H205" />
              {/* E */}
              <path d="M330 62 V205" />
              <path d="M330 62 H390" />
              <path d="M330 133 H378" />
              <path d="M330 205 H390" />
            </g>
            {/* Y 아래 기둥: 초침 */}
            <g className="brand-accent">
              <path
                d="M80 130 L80 205"
                stroke="currentColor"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <circle cx="80" cy="130" r="10" fill="currentColor" />
            </g>
            {/* 콜론: 깜빡이는 시계 점 */}
            <g className="brand-accent brand-colon" fill="currentColor">
              <circle cx="158" cy="108" r="11" />
              <circle cx="158" cy="168" r="11" />
            </g>
            {/* B 아래 칸 속 작은 시곗바늘 */}
            <g
              className="brand-accent"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
            >
              <path d="M247 163.5 V146" />
              <path d="M247 163.5 H261" />
            </g>
            <circle className="brand-accent" cx="247" cy="163.5" r="4.5" fill="currentColor" />
          </svg>
        </h1>

        <div className="header-date">
          {formattedDate}
          <span className="header-clock">
            <span aria-hidden="true"> · </span>
            <time dateTime={today.toISOString()}>
              {clockHour}
              <span className="header-clock-colon">:</span>
              {clockMinute}
            </time>
          </span>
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
              <span
                className="stat-category-dot"
                style={{ backgroundColor: categoryColors.get(category) }}
                aria-hidden="true"
              />
              {category} {count}
            </div>
          );
        })}

      </div>
    </header>
  );
}



export default Header;