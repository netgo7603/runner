'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import GameEngine from '../game/GameEngine';

export default function GameCanvas({ onScoreChange, onCoinsChange, onStateChange, gameRef }) {
    const canvasRef = useRef(null);
    const engineRef = useRef(null);
    const animRef = useRef(null);
    const touchStartY = useRef(null);

    // Initialize engine
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            if (engineRef.current) {
                engineRef.current.resize(canvas.width, canvas.height);
            }
        };

        resize();

        const engine = new GameEngine(canvas);
        engine.onScoreChange = onScoreChange;
        engine.onCoinsChange = onCoinsChange;
        engine.onStateChange = onStateChange;
        engineRef.current = engine;
        if (gameRef) gameRef.current = engine;

        window.addEventListener('resize', resize);

        // Game loop
        let lastTime = 0;
        const loop = (timestamp) => {
            const dt = timestamp - lastTime;
            lastTime = timestamp;

            engine.update();
            engine.draw();

            animRef.current = requestAnimationFrame(loop);
        };
        animRef.current = requestAnimationFrame(loop);

        return () => {
            window.removeEventListener('resize', resize);
            if (animRef.current) cancelAnimationFrame(animRef.current);
        };
    }, []);

    // Update callbacks when they change
    useEffect(() => {
        if (engineRef.current) {
            engineRef.current.onScoreChange = onScoreChange;
            engineRef.current.onCoinsChange = onCoinsChange;
            engineRef.current.onStateChange = onStateChange;
        }
    }, [onScoreChange, onCoinsChange, onStateChange]);

    // Input handlers
    const handleTouchStart = useCallback((e) => {
        e.preventDefault();
        touchStartY.current = e.touches[0].clientY;
    }, []);

    const handleTouchEnd = useCallback((e) => {
        e.preventDefault();
        if (touchStartY.current !== null) {
            const endY = e.changedTouches[0].clientY;
            const diff = endY - touchStartY.current;
            if (diff > 40) {
                // swipe down -> slide
                engineRef.current?.handleInput('slide');
            } else {
                // tap -> jump
                engineRef.current?.handleInput('jump');
            }
            touchStartY.current = null;
        }
    }, []);

    const handleClick = useCallback((e) => {
        engineRef.current?.handleInput('jump');
    }, []);

    const handleKeyDown = useCallback((e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
            e.preventDefault();
            engineRef.current?.handleInput('jump');
        } else if (e.code === 'ArrowDown') {
            e.preventDefault();
            engineRef.current?.handleInput('slide');
        }
    }, []);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);

    return (
        <canvas
            ref={canvasRef}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={handleClick}
            style={{
                display: 'block',
                width: '100%',
                height: '100%',
                touchAction: 'none',
                cursor: 'pointer',
            }}
        />
    );
}
