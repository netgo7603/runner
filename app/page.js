'use client';

import { useState, useRef, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import { HUD, StartScreen, GameOverScreen } from './components/UI';

export default function Home() {
  const [gameState, setGameState] = useState('menu'); // 'menu' | 'playing' | 'gameover'
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [difficulty, setDifficulty] = useState('medium');
  const gameRef = useRef(null);

  const handleScoreChange = useCallback((newScore) => {
    setScore(newScore);
  }, []);

  const handleCoinsChange = useCallback((newCoins) => {
    setCoins(newCoins);
  }, []);

  const handleStateChange = useCallback((newState) => {
    setGameState(newState);
    if (newState === 'gameover' && gameRef.current) {
      setHighScore(gameRef.current.highScore);
    }
  }, []);

  const handleDifficultyChange = useCallback((level) => {
    setDifficulty(level);
    if (gameRef.current) {
      gameRef.current.setDifficulty(level);
      setHighScore(gameRef.current.highScore);
    }
  }, []);

  const handleStart = useCallback(() => {
    if (gameRef.current) {
      gameRef.current.start();
    }
  }, []);

  return (
    <main style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative' }}>
      <GameCanvas
        onScoreChange={handleScoreChange}
        onCoinsChange={handleCoinsChange}
        onStateChange={handleStateChange}
        gameRef={gameRef}
      />

      {gameState === 'playing' && (
        <HUD score={score} coins={coins} difficulty={difficulty} />
      )}

      {gameState === 'menu' && (
        <StartScreen
          onStart={handleStart}
          difficulty={difficulty}
          onDifficultyChange={handleDifficultyChange}
        />
      )}

      {gameState === 'gameover' && (
        <GameOverScreen
          score={score}
          coins={coins}
          highScore={highScore}
          difficulty={difficulty}
          onRestart={handleStart}
          onDifficultyChange={handleDifficultyChange}
        />
      )}
    </main>
  );
}
