import React from 'react'
import './Header.css'

function Header() {
  return (
    <nav>
      <h1 id='brand-name'>Y:BE</h1>
      <ul id="navbar-list">
        <li><a href='https://github.com/jenjemoon/react-todo.git' target='_blank' rel='noopener noreferrer' className='navbar-item'>
            Github
          </a>
        </li>
      </ul>
    </nav>
  )
}

export default Header



// header 추가 사항 : 
// 카테고리별 해야할 일 숫자 나열 / + 오늘 무슨 요일인지? 날짜가 더 나으것같기더,,,

