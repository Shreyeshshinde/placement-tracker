import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const CelebrationContext = createContext(null);

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// One entry per status that deserves a pop-up. Applied is the starting state, so it has none.
const CONTENT = {
  Rejected: {
    emoji: '💪',
    titles: ["Every 'no' gets you closer to a 'yes'", 'This is a setback, not the end', "Rejection is redirection"],
    messages: [
      (c) => `${c} wasn't the one, and that's okay. Review what was asked, sharpen one topic today, and go again.`,
      (c) => `Not this time with ${c}. Pick one weak area, practise it for 30 minutes today, and you'll walk into the next one stronger.`,
      (c) => `Even the best candidates hear "no" many times. Note what you learned from ${c}, revise it, and keep applying.`,
    ],
    tip: '📚 Study tip: solve 2–3 problems on the topic you found hardest, and do one mock interview this week.',
    button: 'Keep going',
  },
  OA: {
    emoji: '📝',
    titles: ["You've been shortlisted for the OA!", 'OA unlocked — nice work!', "You're through to the online assessment!"],
    messages: [
      (c) => `${c} wants to see what you can do. This is your chance to shine.`,
      (c) => `Great progress with ${c}! One step closer to the interview.`,
    ],
    tip: '⏱️ Prep tip: practise timed DSA problems and a quick aptitude set before the test.',
    button: "Let's prepare",
  },
  Interview: {
    emoji: '🎯',
    confetti: 40,
    titles: ['You got the interview!', 'Interview call — amazing!', "You're in the interview round!"],
    messages: [
      (c) => `${c} wants to talk to you. All that preparation is paying off!`,
      (c) => `Huge step with ${c}! Walk in confident — you earned this.`,
    ],
    tip: '🧠 Prep tip: revise your projects, core CS (OS, DBMS, CN, OOP) and practise STAR answers.',
    button: "I'm ready",
  },
  Offer: {
    emoji: '🎉',
    confetti: 90,
    titles: ['Congratulations, you got an offer!', 'OFFER! You did it!', 'Dream achieved — you have an offer!'],
    messages: [
      (c) => `${c} has made you an offer. All the hard work paid off — celebrate this moment!`,
      (c) => `You earned this one with ${c}. Be proud of how far you've come!`,
    ],
    tip: '🥳 Take a moment to celebrate, then thank everyone who helped you along the way.',
    button: 'Celebrate!',
  },
};

const COLORS = ['#5b4bff', '#a855f7', '#ec4899', '#f59e0b', '#16a34a', '#3b82f6', '#ef4444'];

function Confetti({ count }) {
  // Random values are generated once per pop-up.
  const pieces = useMemo(() => Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.6,
    duration: 2.2 + Math.random() * 1.6,
    color: COLORS[i % COLORS.length],
    rotate: Math.random() * 360,
    size: 6 + Math.random() * 6,
  })), [count]);
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p) => (
        <span key={p.id} style={{
          left: `${p.left}%`, background: p.color, width: p.size, height: p.size * 0.45,
          animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s`, transform: `rotate(${p.rotate}deg)`,
        }} />
      ))}
    </div>
  );
}

export function CelebrationProvider({ children }) {
  const [popup, setPopup] = useState(null);
  const buttonRef = useRef(null);

  // Returns true if a pop-up was shown, so callers can skip their plain toast.
  const celebrate = useCallback((status, company = 'This company') => {
    const c = CONTENT[status];
    if (!c) return false;
    setPopup({
      status, emoji: c.emoji, confetti: c.confetti || 0, title: pick(c.titles),
      message: pick(c.messages)(company), tip: c.tip, button: c.button, key: Date.now(),
    });
    return true;
  }, []);

  const close = useCallback(() => setPopup(null), []);

  useEffect(() => {
    if (!popup) return undefined;
    buttonRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [popup, close]);

  return (
    <CelebrationContext.Provider value={celebrate}>
      {children}
      {popup && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          {popup.confetti > 0 && <Confetti key={popup.key} count={popup.confetti} />}
          <div className={`celebrate celebrate-${popup.status.toLowerCase()}`} role="dialog" aria-modal="true"
            aria-labelledby="celebrate-title" aria-describedby="celebrate-msg">
            <div className="celebrate-emoji" aria-hidden="true">{popup.emoji}</div>
            <h3 id="celebrate-title">{popup.title}</h3>
            <p id="celebrate-msg">{popup.message}</p>
            <div className="celebrate-tip">{popup.tip}</div>
            <button ref={buttonRef} type="button" className="btn btn-primary btn-block celebrate-btn" onClick={close}>
              {popup.button}
            </button>
          </div>
        </div>
      )}
    </CelebrationContext.Provider>
  );
}

export function useCelebrate() {
  const ctx = useContext(CelebrationContext);
  if (!ctx) throw new Error('useCelebrate must be used inside CelebrationProvider');
  return ctx;
}
