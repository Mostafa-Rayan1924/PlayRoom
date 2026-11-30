import { useRef, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../shared/mini.css';
import { sfx } from '../shared/sound.js';
import { usePersist } from '../shared/useBest.js';

const GAME_ID = 'mini-arcade';

export default function ReactionGame({ sound }) {
  const { recordPlay } = useStats();
  const [st, patch] = usePersist('mini-arcade.react', { best: 0 });
  const [phase, setPhase] = useState('idle'); // idle | wait | go | early | done
  const [ms, setMs] = useState(0);
  const t0 = useRef(0);
  const timer = useRef(null);
  const stRef = useRef(st);
  stRef.current = st;

  const start = () => {
    clearTimeout(timer.current);
    setPhase('wait');
    timer.current = setTimeout(() => {
      t0.current = performance.now();
      setPhase('go');
      if (sound) sfx.pop();
    }, 1200 + Math.random() * 2800);
  };

  const tap = () => {
    if (phase === 'idle' || phase === 'done' || phase === 'early') { start(); return; }
    if (phase === 'wait') {
      clearTimeout(timer.current);
      setPhase('early');
      if (sound) sfx.wrong();
      return;
    }
    const took = Math.round(performance.now() - t0.current);
    setMs(took);
    setPhase('done');
    recordPlay(GAME_ID, Math.max(1, 1000 - took));
    if (!stRef.current.best || took < stRef.current.best) patch({ best: took });
    if (sound) sfx.correct();
  };

  const label = {
    idle: 'دوس هنا عشان تبدأ',
    wait: 'استنى الأخضر…',
    go: 'دوس دلوقتي!',
    early: 'بدري أوي! دوس عشان تعيد',
    done: `${ms} ميلي ثانية`,
  }[phase];

  return (
    <div>
      <p className="pg-note">لما اللون يقلب أخضر دوس بأسرع ما تقدر. أفضل وقت: <b>{st.best ? `${st.best} م.ث` : 'لسه'}</b></p>
      <button type="button" className={`pg-react ${phase === 'go' ? 'go' : phase === 'wait' ? 'wait' : 'idle'}`} onClick={tap} aria-live="polite">
        {label}
      </button>
      {phase === 'done' && (
        <div style={{ textAlign: 'center', marginTop: 12 }}>
          <Button variant="ghost" onClick={start}>جرب تاني</Button>
        </div>
      )}
    </div>
  );
}
