//frontend/src/Minesweeper.jsx
//AI helped me make this game.
import { useState, useEffect } from 'react';
import './index.css';

const GRID_SIZE = 9;
const MINE_COUNT = 10;

const toKey = (x, y) => `${x},${y}`;

const getCookie = (name) => {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return '';
};

const getNeighbors = (x, y) => {
  const neighbors = [];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE) {
        neighbors.push({ x: nx, y: ny, key: toKey(nx, ny) });
      }
    }
  }
  return neighbors;
};

const createBoard = () => {
  const board = new Map();

  // 1. Initialize empty cells
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      board.set(toKey(x, y), {
        x,
        y,
        isMine: false,
        isRevealed: false,
        isFlagged: false,
        neighborMines: 0,
      });
    }
  }

  //Randomly place mines.
  let placed = 0;
  while (placed < MINE_COUNT) {
    const x = Math.floor(Math.random() * GRID_SIZE);
    const y = Math.floor(Math.random() * GRID_SIZE);
    const cell = board.get(toKey(x, y));
    if (!cell.isMine) {
      cell.isMine = true;
      placed++;
    }
  }

  //Calculate adjacent mine counts.
  for (const cell of board.values()) {
    if (cell.isMine) continue;
    cell.neighborMines = getNeighbors(cell.x, cell.y).filter(
      (n) => board.get(n.key).isMine
    ).length;
  }

  return board;
};

export default function Minesweeper() {
  const loggedInUser =
    document.getElementById('minesweeper-root')?.dataset.username || '';

  const [board, setBoard] = useState(createBoard);
  const [status, setStatus] = useState('playing'); // 'playing' | 'won' | 'lost'
  const [score, setScore] = useState(0);
  const [scoreSaved, setScoreSaved] = useState(false);

  //Reveal a cell (and flood-fill if it has 0 neighboring mines)
  const handleCellClick = (key) => {
    if (status !== 'playing') return;

    const nextBoard = new Map(board);
    const cell = { ...nextBoard.get(key) };

    if (cell.isRevealed || cell.isFlagged) return;

    //Hit a mine -> Game Over.
    if (cell.isMine) {
      for (const [k, c] of nextBoard.entries()) {
        if (c.isMine) nextBoard.set(k, { ...c, isRevealed: true });
      }
      setBoard(nextBoard);
      setStatus('lost');
      return;
    }

    //Flood-fill reveal using a simple queue.
    const queue = [cell];
    let newlyRevealed = 0;

    while (queue.length > 0) {
      const current = queue.shift();
      const currentKey = toKey(current.x, current.y);
      const stored = nextBoard.get(currentKey);

      if (stored.isRevealed || stored.isFlagged) continue;

      nextBoard.set(currentKey, { ...stored, isRevealed: true });
      newlyRevealed++;

      if (stored.neighborMines === 0) {
        for (const n of getNeighbors(stored.x, stored.y)) {
          const neighborCell = nextBoard.get(n.key);
          if (!neighborCell.isRevealed && !neighborCell.isMine) {
            queue.push(neighborCell);
          }
        }
      }
    }

    const newScore = score + newlyRevealed * 10;

    //Check win condition: all non-mine cells revealed.
    const safeCellsRemaining = Array.from(nextBoard.values()).filter(
      (c) => !c.isMine && !c.isRevealed
    ).length;

    setBoard(nextBoard);
    if (safeCellsRemaining === 0) {
      setScore(newScore + 100); // Win bonus
      setStatus('won');
    } else {
      setScore(newScore);
    }
  };

  //Right-click to toggle flag.
  const handleRightClick = (e, key) => {
    e.preventDefault();
    if (status !== 'playing') return;

    const nextBoard = new Map(board);
    const cell = nextBoard.get(key);
    if (cell.isRevealed) return;

    nextBoard.set(key, { ...cell, isFlagged: !cell.isFlagged });
    setBoard(nextBoard);
  };

  //POST score to Django /leaderboards/ when the game ends.
  useEffect(() => {
    if ((status === 'won' || status === 'lost') && loggedInUser && score > 0) {
      const formData = new URLSearchParams();
      formData.append('game_key', 'minesweeper');
      formData.append('score', score);

      fetch('/leaderboards/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'X-CSRFToken': getCookie('csrftoken'),
        },
        body: formData.toString(),
      })
        .then((res) => {
          if (!res.ok) throw new Error(`Server returned ${res.status}`);
          setScoreSaved(true);
        })
        .catch((err) => console.error('Failed to submit score:', err));
    }
  }, [status, loggedInUser, score]);

  const resetGame = () => {
    setBoard(createBoard());
    setStatus('playing');
    setScore(0);
    setScoreSaved(false);
  };

  return (
    <div className="snake-wrapper">
      <div className="snake-hud">
        <span>Score: {score}</span>
        {status === 'won' && <span style={{ color: '#38b000' }}>YOU WIN!</span>}
        {status === 'lost' && <span className="game-over-text">BOOM!</span>}
      </div>

      <table className="snake-table">
        <tbody>
          {Array.from({ length: GRID_SIZE }).map((_, y) => (
            <tr key={y}>
              {Array.from({ length: GRID_SIZE }).map((_, x) => {
                const key = toKey(x, y);
                const cell = board.get(key);

                let cellClass = 'ms-cell';
                let content = '';

                if (cell.isRevealed) {
                  cellClass += cell.isMine ? ' ms-mine' : ' ms-revealed';
                  if (cell.isMine) content = '💣';
                  else if (cell.neighborMines > 0) content = cell.neighborMines;
                } else if (cell.isFlagged) {
                  content = '🚩';
                }

                return (
                  <td
                    key={key}
                    className={cellClass}
                    onClick={() => handleCellClick(key)}
                    onContextMenu={(e) => handleRightClick(e, key)}
                  >
                    {content}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {status !== 'playing' && (
        <div className="game-over-panel">
          <button onClick={resetGame} className="restart-btn">
            Play Again
          </button>
          {scoreSaved && (
            <p className="score-saved-msg">
              Saved score ({score}) for {loggedInUser}
            </p>
          )}
        </div>
      )}
    </div>
  );
}