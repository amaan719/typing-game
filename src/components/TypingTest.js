import React, { useState, useEffect, useRef, useCallback } from "react";

const SENTENCE_BANK = {
  easy: [
    "The cat sat on the mat.",
    "I like to read books.",
    "She runs every morning.",
    "We had pizza for lunch.",
    "He plays football on Sundays.",
  ],
  medium: [
    "The quick brown fox jumps over the lazy dog near the river.",
    "Practice makes a person perfect at any skill they choose to master.",
    "Coding every day slowly builds confidence and real world experience.",
    "A journey of a thousand miles begins with a single step forward.",
    "Typing fast and accurately takes patience, focus, and regular practice.",
  ],
  hard: [
    "Success usually comes to those who are too busy looking for it to notice it has arrived, and simplicity is the ultimate sophistication.",
    "Great things never came from staying inside your comfort zone, and every expert in the world was once a confused beginner who refused to give up.",
    "The only way to do great work is to love what you do, and if you have not found it yet, keep looking and do not settle.",
    "In the middle of every difficulty lies an opportunity, and those who learn to adapt quickly are the ones who ultimately succeed in life.",
  ],
};

const PARAGRAPHS = [
  "The history of computing is full of small ideas that grew into giant industries. A single circuit, once the size of a room, now fits inside a device that rests in your pocket. Every great invention starts as a rough sketch on paper before it changes the world.",
  "Learning to type quickly is less about raw speed and more about rhythm. Your fingers learn the position of every key over time, until typing becomes as natural as speaking. The mistakes you make today are simply lessons your muscles are memorizing for tomorrow.",
  "Mountains have always inspired explorers to push past their limits. Climbers describe the final steps to a summit as both exhausting and deeply peaceful, a strange mix of pain and clarity. Reaching the top is rarely about the view alone, it is about who you became on the way up.",
  "A good story does not need to be long, it only needs to be honest. Readers remember how a piece of writing made them feel long after they forget the exact words. That is the quiet power every writer hopes to discover in their own voice.",
];

const THEMES = ["light", "dark", "sepia", "ocean"];

const KEY_ROWS = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
];

function getRandomItem(pool, prev) {
  if (pool.length === 1) return pool[0];
  let next = prev;
  while (next === prev) {
    next = pool[Math.floor(Math.random() * pool.length)];
  }
  return next;
}

function playBeep(frequency, duration) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
    setTimeout(() => ctx.close(), duration * 1000 + 100);
  } catch (e) {
    // audio not supported, ignore silently
  }
}

function Keyboard({ activeKey }) {
  return (
    <div className="keyboard" aria-hidden="true">
      {KEY_ROWS.map((row, ri) => (
        <div className="key-row" key={ri}>
          {row.map((k) => (
            <span key={k} className={"key" + (activeKey === k ? " key-active" : "")}>
              {k}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function TypingTest() {
  const [mode, setMode] = useState("sentence"); // "sentence" | "paragraph"
  const [difficulty, setDifficulty] = useState("medium");
  const [target, setTarget] = useState(() => getRandomItem(SENTENCE_BANK.medium, null));
  const [typed, setTyped] = useState("");
  const [startTime, setStartTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [theme, setTheme] = useState("light");
  const [mistakes, setMistakes] = useState(0);
  const [activeKey, setActiveKey] = useState(null);

  const inputRef = useRef(null);
  const timerRef = useRef(null);
  const keyTimeoutRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    inputRef.current && inputRef.current.focus();
  }, [target]);

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      clearTimeout(keyTimeoutRef.current);
    };
  }, []);

  const pickNew = useCallback(
    (prevText) => {
      if (mode === "paragraph") return getRandomItem(PARAGRAPHS, prevText);
      return getRandomItem(SENTENCE_BANK[difficulty], prevText);
    },
    [mode, difficulty]
  );

  const resetState = useCallback((sentence) => {
    setTyped("");
    setStartTime(null);
    setElapsed(0);
    setFinished(false);
    setMistakes(0);
    clearInterval(timerRef.current);
    if (sentence) setTarget(sentence);
  }, []);

  const startNew = useCallback(() => {
    resetState(pickNew(target));
  }, [pickNew, target, resetState]);

  const restartSame = useCallback(() => {
    resetState(target);
  }, [target, resetState]);

  const handleDifficultyChange = (e) => {
    const level = e.target.value;
    setDifficulty(level);
    resetState(getRandomItem(SENTENCE_BANK[level], null));
  };

  const handleModeChange = (newMode) => {
    setMode(newMode);
    if (newMode === "paragraph") {
      resetState(getRandomItem(PARAGRAPHS, null));
    } else {
      resetState(getRandomItem(SENTENCE_BANK[difficulty], null));
    }
  };

  const handleKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (k.length === 1) {
      setActiveKey(k);
      clearTimeout(keyTimeoutRef.current);
      keyTimeoutRef.current = setTimeout(() => setActiveKey(null), 150);
    }
  };

  const handleChange = (e) => {
    if (finished) return;
    const value = e.target.value;
    const prevLength = typed.length;

    if (!startTime && value.length > 0) {
      const now = Date.now();
      setStartTime(now);
      timerRef.current = setInterval(() => {
        setElapsed((Date.now() - now) / 1000);
      }, 100);
    }

    if (value.length > prevLength) {
      const lastIndex = value.length - 1;
      const isCorrect = value[lastIndex] === target[lastIndex];
      if (soundOn) playBeep(isCorrect ? 600 : 220, 0.08);
      if (!isCorrect) setMistakes((m) => m + 1);
    }

    setTyped(value);

    if (value.length >= target.length) {
      clearInterval(timerRef.current);
      setFinished(true);
    }
  };

  const correctChars = (() => {
    let correct = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === target[i]) correct++;
    }
    return correct;
  })();

  const accuracy = typed.length === 0 ? 100 : Math.round((correctChars / typed.length) * 100);

  const liveWpm = (() => {
    if (elapsed === 0) return 0;
    const minutes = elapsed / 60;
    return minutes > 0 ? Math.round(correctChars / 5 / minutes) : 0;
  })();

  const shareResult = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 340;
    const ctx = canvas.getContext("2d");

    const bgColors = { light: "#ffffff", dark: "#121212", sepia: "#f4ecd8", ocean: "#0b2545" };
    const textColors = { light: "#1a1a1a", dark: "#f0f0f0", sepia: "#3b2f1e", ocean: "#e8f1f8" };
    const accentColors = { light: "#378add", dark: "#5b9bd9", sepia: "#a9702f", ocean: "#4fc3f7" };

    ctx.fillStyle = bgColors[theme];
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = accentColors[theme];
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("Typing speed test result", 30, 50);

    ctx.fillStyle = textColors[theme];
    ctx.font = "16px sans-serif";
    ctx.fillText(`Mode: ${mode === "paragraph" ? "Paragraph" : "Sentence (" + difficulty + ")"}`, 30, 90);

    const stats = [
      { label: "WPM", value: liveWpm },
      { label: "Accuracy", value: accuracy + "%" },
      { label: "Time", value: elapsed.toFixed(1) + "s" },
      { label: "Mistakes", value: mistakes },
    ];

    stats.forEach((s, i) => {
      const x = 30 + i * 150;
      ctx.fillStyle = accentColors[theme];
      ctx.font = "bold 28px sans-serif";
      ctx.fillText(String(s.value), x, 150);
      ctx.fillStyle = textColors[theme];
      ctx.font = "13px sans-serif";
      ctx.fillText(s.label, x, 172);
    });

    ctx.fillStyle = textColors[theme];
    ctx.font = "italic 14px sans-serif";
    const preview = target.length > 90 ? target.slice(0, 90) + "..." : target;
    wrapText(ctx, preview, 30, 220, 580, 20);

    ctx.font = "12px sans-serif";
    ctx.fillStyle = accentColors[theme];
    ctx.fillText("Made with my typing speed test app", 30, 310);

    canvas.toBlob(async (blob) => {
      const file = new File([blob], "typing-result.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "My typing speed result" });
          return;
        } catch (err) {
          // user cancelled or share failed, fall back to download
        }
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "typing-result.png";
      link.click();
    });
  };

  function wrapText(context, text, x, y, maxWidth, lineHeight) {
    const words = text.split(" ");
    let line = "";
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + " ";
      if (context.measureText(testLine).width > maxWidth && i > 0) {
        context.fillText(line, x, curY);
        line = words[i] + " ";
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    context.fillText(line, x, curY);
  }

  return (
    <div className={"page " + theme}>
      <div className="App">
        <div className="top-bar">
          <div>
            <h1>Typing speed test</h1>
            <p className="subtitle">Type fast, type clean, beat your own record</p>
          </div>
          <div className="top-controls">
            <button className="icon-btn" onClick={() => setSoundOn((s) => !s)}>
              {soundOn ? "Sound: On" : "Sound: Off"}
            </button>
            <select
              className="theme-select"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              {THEMES.map((t) => (
                <option key={t} value={t}>
                  {t[0].toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mode-row">
          <div className="mode-toggle">
            <button
              className={mode === "sentence" ? "mode-btn active" : "mode-btn"}
              onClick={() => handleModeChange("sentence")}
            >
              Sentence
            </button>
            <button
              className={mode === "paragraph" ? "mode-btn active" : "mode-btn"}
              onClick={() => handleModeChange("paragraph")}
            >
              Paragraph
            </button>
          </div>

          {mode === "sentence" && (
            <div className="difficulty-row">
              <label htmlFor="difficulty">Difficulty:</label>
              <select id="difficulty" value={difficulty} onChange={handleDifficultyChange}>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          )}
        </div>

        <div className="typing-test">
          <div className="stats">
            <div className="stat-card">
              <p className="stat-label">WPM</p>
              <p className="stat-value">{liveWpm}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Accuracy</p>
              <p className="stat-value">{accuracy}%</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Time</p>
              <p className="stat-value">{elapsed.toFixed(1)}s</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Mistakes</p>
              <p className="stat-value">{mistakes}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Characters</p>
              <p className="stat-value">
                {typed.length}/{target.length}
              </p>
            </div>
          </div>

          <div className="progress-bar-track">
            <div
              className="progress-bar-fill"
              style={{ width: Math.min(100, Math.round((typed.length / target.length) * 100)) + "%" }}
            ></div>
          </div>

          <div className="sentence-box" key={target} ref={cardRef}>
            <p>
              {target.split("").map((char, i) => {
                let className = "char-pending";
                if (i < typed.length) {
                  className = typed[i] === char ? "char-correct" : "char-wrong";
                } else if (i === typed.length) {
                  className = "char-current";
                }
                return (
                  <span key={i} className={className}>
                    {char}
                  </span>
                );
              })}
            </p>
          </div>

          <textarea
            ref={inputRef}
            rows={mode === "paragraph" ? 5 : 3}
            value={typed}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={finished}
            placeholder="Typing yahan shuru karo..."
          />

          <Keyboard activeKey={activeKey} />

          <div className="actions">
            <button onClick={restartSame}>Restart timer</button>
            <button onClick={startNew}>New text</button>
            {finished && <button onClick={shareResult}>Share result</button>}
          </div>

          {finished && (
            <p className="result-msg">
              Done! {liveWpm} WPM, {accuracy}% accuracy, {mistakes} mistakes.
            </p>
          )}
        </div>

        <footer className="footer">
          <img src="/developer-logo.png" alt="Amaan Web Tech logo" className="footer-logo" />
          <p className="footer-text">Developed By : <span>Amaan Web Tech</span></p>
        </footer>
      </div>
    </div>
  );
}