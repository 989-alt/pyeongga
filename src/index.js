import React from 'react';
    import ReactDOM from 'react-dom/client';
    import OneFile from './OneFile';
    
    // Tailwind CSS는 설치되어 있다고 가정합니다.
    // 만약 Tailwind가 작동하지 않는다면, Tailwind CSS를 프로젝트에 설치하고 구성해야 합니다.
    
    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(
      <React.StrictMode>
        <OneFile />
      </React.StrictMode>
    );