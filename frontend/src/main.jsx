// frontend/src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import Minesweeper from '/src/Minesweeper.jsx';
import './index.css';

const snakeRoot = document.getElementById('snake-root');
if (snakeRoot) {
  ReactDOM.createRoot(snakeRoot).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

const minesweeperRoot = document.getElementById('minesweeper-root');
if (minesweeperRoot) {
  ReactDOM.createRoot(minesweeperRoot).render(
    <React.StrictMode>
      <Minesweeper />
    </React.StrictMode>
  );
}