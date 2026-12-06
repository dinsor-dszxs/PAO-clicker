
"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";

// ป้องกันการสร้าง Anonymous User ซ้ำระหว่างโหลดหน้า
let authPromise: Promise<string> | null = null;

function getAnonymousUserId(): Promise<string> {
  if (!authPromise) {
    authPromise = (async () => {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (sessionData.session) {
        return sessionData.session.user.id;
      }

      const { data, error } =
        await supabase.auth.signInAnonymously();

      if (error) throw error;
      if (!data.user) throw new Error("ไม่พบ User ID");

      return data.user.id;
    })().catch((error) => {
      authPromise = null;
      throw error;
    });
  }

  return authPromise;
}

export default function Home() {
  const [count, setCount] = useState(0);
  const [displayName, setDisplayName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [nameStatus, setNameStatus] = useState("");

  const [userId, setUserId] = useState("");
  const [authStatus, setAuthStatus] = useState("กำลังเข้าสู่ระบบ...");
  const [saveStatus, setSaveStatus] = useState("รอบันทึกคะแนน");

  const [supabaseStatus, setSupabaseStatus] =
    useState("ยังไม่ได้ทดสอบ");

  const [loaded, setLoaded] = useState(false);
  const [audioContext, setAudioContext] =
    useState<AudioContext | null>(null);

  const levels = [
    { name: "Puppy", min: 0 },
    { name: "Dog Lover", min: 50 },
    { name: "Dog Master", min: 200 },
    { name: "PAO Legend", min: 500 },
  ];
  
const [leaderboard, setLeaderboard] = useState<
  {
    user_id: string;
    display_name: string;
    score: number;
  }[]
>([]);

const [leaderboardLoading, setLeaderboardLoading] =
  useState(false);


  const currentLevel =
    [...levels].reverse().find((level) => count >= level.min)!;

  const nextLevel = levels.find((level) => count < level.min);

  const progress = nextLevel
    ? ((count - currentLevel.min) /
        (nextLevel.min - currentLevel.min)) * 100
    : 100;

  // โหลดคะแนนและชื่อจากเครื่อง
  useEffect(() => {
    const savedCount = localStorage.getItem("pao-clicker-count");
    const savedName = localStorage.getItem("pao-clicker-name");

    if (savedCount !== null) {
      const parsed = Number(savedCount);

      if (Number.isSafeInteger(parsed) && parsed >= 0) {
        setCount(parsed);
      }
    }

    if (savedName !== null) {
      setDisplayName(savedName);
      setSavedName(savedName);
    }

    setLoaded(true);
  }, []);

  // บันทึกคะแนนลงเครื่อง
  useEffect(() => {
    if (loaded) {
      localStorage.setItem("pao-clicker-count", String(count));
    }
  }, [count, loaded]);

  // เข้าสู่ระบบ Anonymous อัตโนมัติ
  useEffect(() => {
    let active = true;

    async function login() {
      try {
        const id = await getAnonymousUserId();

        if (active) {
          setUserId(id);
          setAuthStatus("เข้าสู่ระบบสำเร็จ!");
            void loadLeaderboard();
        }
      } catch (error) {
        console.error("Login error:", error);

        if (active) {
          setAuthStatus("เข้าสู่ระบบไม่สำเร็จ");
        }
      }
    }

    void login();
    return () => {
      active = false;
    };
  }, []);

async function testLeaderboard() {
  const { data, error } = await supabase
    .from("leaderboard")
    .select("user_id, display_name, score, updated_at")
    .limit(10);

  if (error) {
    console.error("Leaderboard error:", error);
    alert("เกิดข้อผิดพลาด: " + error.message);
    return;
  }

  console.log("Leaderboard:", data);
  alert("อ่าน Leaderboard สำเร็จ!");
}

async function loadLeaderboard() {
  setLeaderboardLoading(true);

  const { data, error } = await supabase
    .from("leaderboard")
    .select("user_id, display_name, score")
    .order("score", { ascending: false })
    .limit(10);

  if (error) {
    console.error("Load leaderboard error:", error);
  } else {
    setLeaderboard(data ?? []);
  }

  setLeaderboardLoading(false);
}

  // บันทึกชื่อผู้เล่น
  function saveDisplayName() {
    const name = displayName.trim();

    if (!name) {
      setNameStatus("กรุณากรอกชื่อก่อนบันทึก");
      return;
    }

    localStorage.setItem("pao-clicker-name", name);
    setDisplayName(name);
    setSavedName(name);
    setNameStatus("บันทึกชื่อสำเร็จ!");
  }

  // Auto Save คะแนนลง Supabase
  useEffect(() => {
    if (!loaded || !userId || !savedName.trim()) return;

    let active = true;

    async function saveScore() {
      setSaveStatus("กำลังบันทึกคะแนน...");

      const { error } = await supabase
        .from("leaderboard")
        .upsert(
          {
            user_id: userId,
            display_name: savedName,
            score: count,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "user_id",
          }
        );

      if (!active) return;

      if (error) {
        console.error("Save score error:", error);
        setSaveStatus("บันทึกไม่สำเร็จ: " + error.message);
      } else {
        setSaveStatus("บันทึกคะแนนออนไลน์สำเร็จ!");
        void loadLeaderboard();
      }
    }

    void saveScore();

    return () => {
      active = false;
    };
  }, [count, savedName, userId, loaded]);

  // เสียงเห่าและเพิ่มคะแนน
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

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      now + 0.2
    );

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

{/* Global Leaderboard */}
<div className="leaderboard">
  <h2>🏆 Global Leaderboard</h2>

  <button onClick={loadLeaderboard}>
    🔄 โหลดอันดับคะแนน
  </button>

  {leaderboardLoading ? (
    <p>กำลังโหลดอันดับ...</p>
  ) : leaderboard.length === 0 ? (
    <p>ยังไม่มีข้อมูลคะแนน</p>
  ) : (
    <div>
      {leaderboard.map((player, index) => (
        <div
          key={player.user_id}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "12px",
            margin: "8px 0",
            borderRadius: "10px",
            background: "#f3f3f3",
            color: "#222",
          }}
        >
          <span>
            {index === 0
              ? "🥇"
              : index === 1
              ? "🥈"
              : index === 2
              ? "🥉"
              : `${index + 1}.`}
            {" "}
            {player.display_name}
          </span>

          <strong>{player.score} คะแนน</strong>
        </div>
      ))}
    </div>
  )}
</div>


      <section className="content">
        <p className="eyebrow">WELCOME TO</p>
        <h2>Doggy World!</h2>

        <p className="description">
          คลิกที่น้องหมา แล้วฟังเสียงเห่ากัน!
        </p>

        {/* ระบบชื่อผู้เล่น */}
        <div style={{ margin: "20px auto", textAlign: "center" }}>
          <h3>👤 Player Name</h3>

          <input
            type="text"
            placeholder="กรอกชื่อผู้เล่น"
            value={displayName}
            maxLength={20}
            onChange={(e) => {
              setDisplayName(e.target.value);
              setNameStatus("");
            }}
            style={{
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              marginRight: "8px",
              maxWidth: "180px",
            }}
          />

          <button onClick={saveDisplayName}>
            บันทึกชื่อ
          </button>

          <p>{nameStatus}</p>

          {savedName && (
            <p>ยินดีต้อนรับ {savedName} 🐶</p>
          )}
        </div>

        {/* สถานะผู้เล่น */}
        <div style={{ textAlign: "center", margin: "15px" }}>
          <p>👤 {authStatus}</p>
          <p>☁️ {saveStatus}</p>
        </div>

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

        {/* ระบบ Level */}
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

        {/* ตัวนับคะแนน */}
        <div className="counter">
          <span>🐶</span>
          <span>น้องเห่าไปแล้ว</span>
          <strong>{count}</strong>
          <span>ครั้ง</span>
        </div>

        <button onClick={testLeaderboard}>
          ทดสอบ Leaderboard
        </button>
      </section>

      <div style={{ marginTop: "25px", textAlign: "center" }}>
        <p>{supabaseStatus}</p>
      </div>

      <footer>Made with ❤️ for dog lovers</footer>
    </main>
  );
}
