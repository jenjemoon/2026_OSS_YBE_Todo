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