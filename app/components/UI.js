'use client';

import styles from './UI.module.css';

export function HUD({ score, coins }) {
    return (
        <div className={styles.hud}>
            <div className={styles.scoreBox}>
                <span className={styles.scoreLabel}>SCORE</span>
                <span className={styles.scoreValue}>{score.toLocaleString()}</span>
            </div>
            <div className={styles.coinBox}>
                <span className={styles.coinIcon}>⭐</span>
                <span className={styles.coinValue}>{coins}</span>
            </div>
        </div>
    );
}

export function StartScreen({ onStart }) {
    return (
        <div className={styles.overlay}>
            <div className={styles.menuCard}>
                <div className={styles.titleGlow}>
                    <h1 className={styles.title}>COSMIC</h1>
                    <h1 className={styles.titleAccent}>DASH</h1>
                </div>
                <div className={styles.subtitle}>🚀 우주를 달려라!</div>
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

export function GameOverScreen({ score, coins, highScore, onRestart }) {
    const isNewRecord = score >= highScore && score > 0;
    return (
        <div className={styles.overlay}>
            <div className={styles.menuCard}>
                {isNewRecord && (
                    <div className={styles.newRecord}>🎉 NEW RECORD! 🎉</div>
                )}
                <h1 className={styles.gameOverTitle}>GAME OVER</h1>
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
                        <span className={styles.resultLabel}>BEST</span>
                        <span className={styles.resultBest}>{highScore.toLocaleString()}</span>
                    </div>
                </div>
                <button className={styles.restartBtn} onClick={onRestart}>
                    다시 하기
                </button>
            </div>
        </div>
    );
}
