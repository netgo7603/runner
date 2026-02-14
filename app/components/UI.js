'use client';

import styles from './UI.module.css';

const DIFFICULTIES = [
    { key: 'easy', label: '초급', emoji: '🌱', desc: '느리고 쉬운' },
    { key: 'medium', label: '중급', emoji: '🔥', desc: '보통 속도' },
    { key: 'hard', label: '고급', emoji: '💀', desc: '빠르고 어려운' },
];

export function HUD({ score, coins, difficulty }) {
    const diff = DIFFICULTIES.find(d => d.key === difficulty);
    return (
        <div className={styles.hud}>
            <div className={styles.scoreBox}>
                <span className={styles.scoreLabel}>SCORE</span>
                <span className={styles.scoreValue}>{score.toLocaleString()}</span>
            </div>
            <div className={styles.hudRight}>
                {diff && (
                    <div className={styles.diffBadge} data-level={difficulty}>
                        {diff.emoji} {diff.label}
                    </div>
                )}
                <div className={styles.coinBox}>
                    <span className={styles.coinIcon}>⭐</span>
                    <span className={styles.coinValue}>{coins}</span>
                </div>
            </div>
        </div>
    );
}

export function StartScreen({ onStart, difficulty, onDifficultyChange }) {
    return (
        <div className={styles.overlay}>
            <div className={styles.menuCard}>
                <div className={styles.titleGlow}>
                    <h1 className={styles.title}>COSMIC</h1>
                    <h1 className={styles.titleAccent}>DASH</h1>
                </div>
                <div className={styles.subtitle}>🚀 우주를 달려라!</div>

                {/* Difficulty Selection */}
                <div className={styles.diffSection}>
                    <span className={styles.diffTitle}>난이도 선택</span>
                    <div className={styles.diffButtons}>
                        {DIFFICULTIES.map(d => (
                            <button
                                key={d.key}
                                className={`${styles.diffBtn} ${difficulty === d.key ? styles.diffBtnActive : ''}`}
                                data-level={d.key}
                                onClick={(e) => { e.stopPropagation(); onDifficultyChange(d.key); }}
                            >
                                <span className={styles.diffEmoji}>{d.emoji}</span>
                                <span className={styles.diffLabel}>{d.label}</span>
                                <span className={styles.diffDesc}>{d.desc}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <button className={styles.startBtn} onClick={onStart}>
                    START
                </button>
                <div className={styles.instructions}>
                    <div className={styles.instructRow}>
                        <span className={styles.instructIcon}>👆</span>
                        <span>터치/클릭 = 점프</span>
                    </div>
                    <div className={styles.instructRow}>
                        <span className={styles.instructIcon}>👇</span>
                        <span>아래로 스와이프 = 슬라이딩</span>
                    </div>
                    <div className={styles.instructRow}>
                        <span className={styles.instructIcon}>⭐</span>
                        <span>별을 모으고 파워업을 얻자!</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function GameOverScreen({ score, coins, highScore, difficulty, onRestart, onDifficultyChange }) {
    const isNewRecord = score >= highScore && score > 0;
    const diff = DIFFICULTIES.find(d => d.key === difficulty);
    return (
        <div className={styles.overlay}>
            <div className={styles.menuCard}>
                {isNewRecord && (
                    <div className={styles.newRecord}>🎉 NEW RECORD! 🎉</div>
                )}
                <h1 className={styles.gameOverTitle}>GAME OVER</h1>

                <div className={styles.diffBadgeLarge} data-level={difficulty}>
                    {diff?.emoji} {diff?.label}
                </div>

                <div className={styles.resultGrid}>
                    <div className={styles.resultItem}>
                        <span className={styles.resultLabel}>SCORE</span>
                        <span className={styles.resultValue}>{score.toLocaleString()}</span>
                    </div>
                    <div className={styles.resultItem}>
                        <span className={styles.resultLabel}>COINS</span>
                        <span className={styles.resultValue}>⭐ {coins}</span>
                    </div>
                    <div className={styles.resultItem}>
                        <span className={styles.resultLabel}>BEST ({diff?.label})</span>
                        <span className={styles.resultBest}>{highScore.toLocaleString()}</span>
                    </div>
                </div>

                {/* Difficulty change on game over */}
                <div className={styles.diffSection}>
                    <span className={styles.diffTitle}>난이도 변경</span>
                    <div className={styles.diffButtons}>
                        {DIFFICULTIES.map(d => (
                            <button
                                key={d.key}
                                className={`${styles.diffBtn} ${difficulty === d.key ? styles.diffBtnActive : ''}`}
                                data-level={d.key}
                                onClick={(e) => { e.stopPropagation(); onDifficultyChange(d.key); }}
                            >
                                <span className={styles.diffEmoji}>{d.emoji}</span>
                                <span className={styles.diffLabel}>{d.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <button className={styles.restartBtn} onClick={onRestart}>
                    다시 하기
                </button>
            </div>
        </div>
    );
}
