
"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [count, setCount] = useState(0);
  const levels = [
  { name: "Puppy", min: 0 },
  { name: "Dog Lover", min: 50 },
  { name: "Dog Master", min: 200 },
  { name: "PAO Legend", min: 500 },
];

const currentLevel =
  [...levels].reverse().find((level) => count >= level.min)!;

const nextLevel = levels.find((level) => count < level.min);

const progress = nextLevel
  ? ((count - currentLevel.min) /
      (nextLevel.min - currentLevel.min)) * 100
  : 100;
  const [loaded, setLoaded] = useState(false);
  const [audioContext, setAudioContext] =
    useState<AudioContext | null>(null);

  // โหลดคะแนนที่เคยบันทึกไว้
  useEffect(() => {
    const savedCount = localStorage.getItem("pao-clicker-count");

    if (savedCount !== null) {
      const parsed = Number(savedCount);
      if (Number.isSafeInteger(parsed) && parsed >= 0) {
        setCount(parsed);
      }
    }

    setLoaded(true);
  }, []);

  // บันทึกคะแนนทุกครั้งที่คะแนนเปลี่ยน
  useEffect(() => {
    if (loaded) {
      localStorage.setItem("pao-clicker-count", String(count));
    }
  }, [count, loaded]);

  function bark() {
    const AudioContextClass =
      window.AudioContext ||
      (window as any).webkitAudioContext;

    const ctx = audioContext || new AudioContextClass();

    if (!audioContext) setAudioContext(ctx);

    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(430, now);
    oscillator.frequency.exponentialRampToValueAtTime(
      120,
      now + 0.18
    );

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.21);

    setCount((previous) => previous + 1);
  }

  return (
    <main className="page">
      <header className="header">
        <h1>PAO clicker 🐾</h1>
        <span>Just for fun</span>
      </header>

      <section className="content">
        <p className="eyebrow">WELCOME TO</p>
        <h2>Doggy World!</h2>
        <p className="description">
          คลิกที่น้องหมา แล้วฟังเสียงเห่ากัน!
        </p>

        <button
          className="dog-button"
          onClick={bark}
          aria-label="คลิกเพื่อให้สุนัขเห่า"
        >
          <img
            className="dog"
            src="/dog.WEBP"
            alt="PAO"
          />
          <span className="click-text">CLICK ME!</span>
        </button>

        <div className="level-box">
  <h3>🏆 {currentLevel.name}</h3>

  <p>
    {nextLevel
      ? `อีก ${nextLevel.min - count} คะแนน จะเลื่อน Level!`
      : "คุณคือ PAO Legend แล้ว!"}
  </p>

  <div className="level-progress">
    <div
      className="level-progress-fill"
      style={{ width: `${progress}%` }}
    />
  </div>

  <small>
    {nextLevel
      ? `${count} / ${nextLevel.min} คะแนน`
      : "MAX LEVEL"}
  </small>
</div>
        <div className="counter">
          <span>🐶</span>
          <span>น้องเห่าไปแล้ว</span>
          <strong>{count}</strong>
          <span>ครั้ง</span>
        </div>
      </section>

      <footer>Made with ❤️ for dog lovers</footer>
    </main>
  );
}
