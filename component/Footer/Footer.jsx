import React from 'react'
import './Footer.css'

// 푸터: 서비스 한 줄 소개 + 원본 출처 표기 (MIT 라이선스)
function Footer() {
  return (
    <footer>
      <div id='copyright-text'>
        <p className='footer-tagline'>Y:BE · 계획과 실제 사이를 기록해요</p>
        <p className='footer-credit'>
          Based on{' '}
          <a
            href='https://github.com/zikreddincikla/react-todo'
            target='_blank'
            rel='noreferrer'
          >
            react-todo
          </a>{' '}
          by Zikreddin (MIT) · &copy; 2026 Y:BE
        </p>
      </div>
    </footer>
  )
}

export default Footer