import { useState } from 'react';
import { Volume2, VolumeX, Zap, Bug, Target } from 'lucide-react';
import '../shared/mini.css';
import { usePersist } from '../shared/useBest.js';
import ReactionGame from './ReactionGame.jsx';
import SnakeGame from './SnakeGame.jsx';
import WhackGame from './WhackGame.jsx';
import './mini-arcade.css';

const TABS = [
  { id: 'react', label: 'رد الفعل', icon: Zap },
  { id: 'snake', label: 'الثعبان', icon: Bug },
  { id: 'whack', label: 'اضرب القنفذ', icon: Target },
];

export default function MiniArcade() {
  const [st, patch] = usePersist('mini-arcade', { sound: true });
  const [tab, setTab] = useState('react');

  return (
    <div className="pg" style={{ '--pg-glow': 'rgba(168,85,247,.18)' }}>
      <div className="panel pg-bar">
        <div className="ma-seg" role="radiogroup" aria-label="اختار لعبة">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className={`ma-seg__btn ${tab === id ? 'is-on' : ''}`} onClick={() => setTab(id)}>
              <Icon size={14} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} />{label}
            </button>
          ))}
        </div>
        <div className="pg-bar__actions">
          <button type="button" className="btn btn--ghost btn--sm" aria-label="الصوت" onClick={() => patch({ sound: !st.sound })}>{st.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
        </div>
      </div>
      <div className="panel" style={{ padding: 16 }}>
        {tab === 'react' && <ReactionGame sound={st.sound} />}
        {tab === 'snake' && <SnakeGame sound={st.sound} />}
        {tab === 'whack' && <WhackGame sound={st.sound} />}
      </div>
    </div>
  );
}
