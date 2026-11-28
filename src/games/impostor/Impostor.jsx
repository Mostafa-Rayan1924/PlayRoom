import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Users, Timer, Trophy, RotateCcw, Shuffle, Plus, VenetianMask, Play, Pause, Vote, ArrowLeft, History } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import './impostor.css';
import { CATEGORIES, bankSize } from './words.js';
import {
  LIMITS, maxImpostors, pickImpostors, pickWord, validateSetup, tally, scoreRound, guessMatches, shuffle,
} from './logic.js';
import { loadStore, saveStore, recordMatch, nameKey } from './store.js';

const GAME_ID = 'impostor';
const DIFFS = [['easy', 'سهل'], ['medium', 'متوسط'], ['hard', 'صعب'], ['mixed', 'منوّع']];
const DISCUSS = [60, 120, 180, 300, 480];
const VOTE_T = [10, 20, 30, 60];
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const catOf = (id) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
let gid = 0;

function useCountdown(total, running, onEnd, resetKey) {
  const [left, setLeft] = useState(total);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const leftRef = useRef(total);
  useEffect(() => {
    leftRef.current = total;
    setLeft(total);
  }, [total, resetKey]);
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      leftRef.current -= 1;
      setLeft(leftRef.current);
      if (leftRef.current <= 0) {
        clearInterval(id);
        endRef.current?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [running, resetKey]);
  const add = (n) => {
    leftRef.current += n;
    setLeft(leftRef.current);
  };
  return { left: Math.max(0, left), add };
}

function Seg({ value, options, onChange, label }) {
  return (
    <div className="rts-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" className={`rts-seg__btn ${value === v ? 'is-on' : ''}`} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export default function Impostor() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(() => loadStore());
  const [view, setView] = useState('setup');
  const [g, setG] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [errors, setErrors] = useState([]);
  const [showBoard, setShowBoard] = useState(false);
  const [session, setSession] = useState({}); // مجموع نقاط الجلسة (rematch)
  const [guessText, setGuessText] = useState('');
  const [guessIdx, setGuessIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const recorded = useRef(null);

  const persist = useCallback((next) => {
    setStore(next);
    saveStore(next);
  }, []);
  const patchStore = (p) => persist({ ...store, ...p });
  const setSettings = (p) => patchStore({ settings: { ...store.settings, ...p } });
  const st = store.settings;

  /* ---------- Setup ---------- */
  const setCount = (n) => {
    const names = [...store.names];
    while (names.length < n) names.push('');
    names.length = n;
    const imp = Math.min(st.impostors, maxImpostors(n));
    persist({ ...store, names, settings: { ...st, impostors: imp } });
  };
  const setName = (i, v) => {
    const names = [...store.names];
    names[i] = v;
    patchStore({ names });
  };
  const customList = useMemo(
    () => store.customWords.split(/[\n,،]+/).map((w) => w.trim()).filter(Boolean),
    [store.customWords],
  );

  const deal = useCallback(
    (opts = {}) => {
      const { keepRoles = false, prev = null } = opts;
      const players = prev
        ? prev.players
        : store.names.map((n, i) => ({ id: `p${i}`, name: n.trim() }));
      const { entry, used } = pickWord(st.category, st.difficulty, customList, store.used);
      if (!entry) {
        setErrors(['مفيش كلمات في التصنيف ده.']);
        setView('setup');
        return;
      }
      const impostorIds = keepRoles && prev ? prev.impostorIds : pickImpostors(players, st.impostors);
      const order = shuffle(players.map((p) => p.id));
      persist({ ...store, used });
      gid += 1;
      setG({
        id: `${Date.now()}-${gid}`, players, impostorIds, entry, word: entry.word, category: st.category,
        order, revealIdx: 0, voteIdx: 0, votes: {}, starter: players.find((p) => p.id === order[0]).name,
        accused: [], guesses: {}, queue: [],
      });
      setRevealed(false);
      setGuessText('');
      setGuessIdx(0);
      setPaused(false);
      setView('dealPrivacy');
    },
    [store, st, customList, persist],
  );

  const start = () => {
    const errs = validateSetup({ names: store.names, impostors: st.impostors, category: st.category, customWords: customList });
    setErrors(errs);
    if (errs.length) return;
    setSession({});
    deal();
  };

  const curReveal = g ? g.players.find((p) => p.id === g.order[g.revealIdx]) : null;
  const isImp = (id) => g?.impostorIds.includes(id);

  const nextReveal = () => {
    setRevealed(false);
    if (g.revealIdx + 1 >= g.players.length) {
      setView('discuss');
    } else {
      setG({ ...g, revealIdx: g.revealIdx + 1 });
      setView('dealPrivacy');
    }
  };

  /* ---------- Voting ---------- */
  const voters = g ? g.order.map((id) => g.players.find((p) => p.id === id)) : [];
  const curVoter = g ? voters[g.voteIdx] : null;
  const submitVote = useCallback(
    (target) => {
      setG((cur) => {
        if (!cur) return cur;
        const voterId = cur.order[cur.voteIdx];
        const votes = { ...cur.votes, [voterId]: target };
        if (cur.voteIdx + 1 >= cur.order.length) {
          const t = tally(cur.players, votes, cur.impostorIds.length);
          const queue = t.accused.filter((id) => cur.impostorIds.includes(id));
          setTimeout(() => setView('tally'), 0);
          return { ...cur, votes, accused: t.accused, queue };
        }
        setTimeout(() => setView('votePrivacy'), 0);
        return { ...cur, votes, voteIdx: cur.voteIdx + 1 };
      });
    },
    [],
  );

  /* ---------- Final ---------- */
  const result = useMemo(
    () => (view === 'final' && g ? scoreRound(g, g.accused, g.guesses) : null),
    [view, g],
  );
  useEffect(() => {
    if (view !== 'final' || !g || !result || recorded.current === g.id) return;
    recorded.current = g.id;
    persist(recordMatch(store, { ...g, ...result, impostorIds: g.impostorIds }));
    setSession((s) => {
      const n = { ...s };
      g.players.forEach((p) => {
        n[nameKey(p.name)] = { name: p.name, points: (n[nameKey(p.name)]?.points ?? 0) + (result.points[p.id] ?? 0) };
      });
      return n;
    });
    recordPlay(GAME_ID, result.normalWin ? 1 : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, g?.id]);

  const goAfterTally = () => {
    if (g.queue.length) {
      setGuessIdx(0);
      setGuessText('');
      setView('guess');
    } else setView('final');
  };
  const submitGuess = (skip) => {
    const id = g.queue[guessIdx];
    const ok = skip ? false : guessMatches(guessText, g.entry);
    const guesses = { ...g.guesses, [id]: ok };
    setG({ ...g, guesses, lastGuess: { id, ok, text: skip ? '' : guessText } });
    setView('guessResult');
  };
  const afterGuess = () => {
    setGuessText('');
    if (guessIdx + 1 < g.queue.length) {
      setGuessIdx(guessIdx + 1);
      setView('guess');
    } else setView('final');
  };

  /* ---------- Timers ---------- */
  const disc = useCountdown(st.discussion, view === 'discuss' && !paused, () => setView('votePrivacy'), g?.id);
  const voteT = useCountdown(st.voting, view === 'vote', () => submitVote(null), `${g?.id}-${g?.voteIdx}`);
  // الدخول لمرحلة التصويت من نهاية المناقشة لازم يصفّر التصويت
  const goVote = () => {
    setG((cur) => ({ ...cur, voteIdx: 0, votes: {} }));
    setView('votePrivacy');
  };
  const leaderboard = useMemo(
    () => Object.values(store.wins).sort((a, b) => b.wins - a.wins || a.games - b.games),
    [store.wins],
  );
  const sessionBoard = Object.values(session).sort((a, b) => b.points - a.points);

  const clearStats = () => persist({ ...store, wins: {}, history: [] });

  /* ================= Views ================= */
  if (view === 'setup') {
    const n = store.names.length;
    const maxImp = maxImpostors(n);
    return (
      <div className="rts imp">
        <div className="rts-card rts-hero imp-hero">
          <div>
            <h3><VenetianMask size={22} /> الجاسوس</h3>
            <p>موبايل واحد وأصحابك. كلكم بتاخدوا نفس الكلمة السرية إلا الجاسوس، وهو لازم يخمّنها من كلامكم من غير ما يتكشف.</p>
          </div>
          <div className="rts-stats">
            <div><b>{leaderboard.reduce((a, p) => Math.max(a, p.games), 0)}</b><span>أكتر ماتشات للاعب</span></div>
            <div><b>{store.history.length}</b><span>ماتشات محفوظة</span></div>
          </div>
        </div>

        <div className="rts-card">
          <h3><Users size={20} /> اللاعبين</h3>
          <div className="imp-count">
            <button type="button" className="rts-iconbtn" aria-label="لاعب أقل" disabled={n <= LIMITS.minPlayers} onClick={() => setCount(n - 1)}>−</button>
            <b>{n}</b>
            <button type="button" className="rts-iconbtn" aria-label="لاعب أكتر" disabled={n >= LIMITS.maxPlayers} onClick={() => setCount(n + 1)}><Plus size={16} /></button>
            <span className="rts-fine">من ٣ لـ ١٢ لاعب</span>
          </div>
          <div className="imp-names">
            {store.names.map((name, i) => (
              <input
                key={i}
                className="imp-input"
                placeholder={`اسم اللاعب ${i + 1}`}
                value={name}
                maxLength={20}
                aria-label={`اسم اللاعب ${i + 1}`}
                onChange={(e) => setName(i, e.target.value)}
              />
            ))}
          </div>
        </div>

        <div className="rts-card">
          <h3>التصنيف</h3>
          <div className="imp-cats">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" className={`rts-mode ${st.category === c.id ? 'is-on' : ''}`} onClick={() => setSettings({ category: c.id })}>
                <b>{c.emoji} {c.label}</b>
                <span>{c.id === 'custom' ? `${customList.length} كلمة من عندك` : `${bankSize(c.id)} كلمة (قابلة للتوسعة)`}</span>
              </button>
            ))}
          </div>
          {st.category === 'custom' ? (
            <div>
              <div className="rts-label">كلماتك المخصصة (كلمة في كل سطر أو بينهم فاصلة)</div>
              <textarea
                className="imp-input imp-textarea"
                rows={5}
                value={store.customWords}
                placeholder={'مثلاً:\nأوضة النوم\nالمترو\nكوباية الشاي'}
                onChange={(e) => patchStore({ customWords: e.target.value })}
              />
            </div>
          ) : null}
        </div>

        <div className="rts-card">
          <h3>الإعدادات</h3>
          <div className="rts-opts">
            <div>
              <div className="rts-label">الصعوبة</div>
              <Seg value={st.difficulty} options={DIFFS} onChange={(v) => setSettings({ difficulty: v })} label="الصعوبة" />
            </div>
            <div>
              <div className="rts-label">عدد الجواسيس (أقصى {maxImp})</div>
              <Seg
                value={Math.min(st.impostors, maxImp)}
                options={Array.from({ length: maxImp }, (_, i) => [i + 1, String(i + 1)])}
                onChange={(v) => setSettings({ impostors: v })}
                label="عدد الجواسيس"
              />
            </div>
            <div>
              <div className="rts-label">وقت المناقشة</div>
              <Seg value={st.discussion} options={DISCUSS.map((s) => [s, `${s / 60} د`])} onChange={(v) => setSettings({ discussion: v })} label="وقت المناقشة" />
            </div>
            <div>
              <div className="rts-label">وقت التصويت (لكل لاعب)</div>
              <Seg value={st.voting} options={VOTE_T.map((s) => [s, `${s} ث`])} onChange={(v) => setSettings({ voting: v })} label="وقت التصويت" />
            </div>
          </div>
          <label className="imp-check">
            <input type="checkbox" checked={st.showCategoryToImpostor} onChange={(e) => setSettings({ showCategoryToImpostor: e.target.checked })} />
            الجاسوس يشوف اسم التصنيف
          </label>
        </div>

        {errors.length ? <div className="rts-warn imp-errors" role="alert">{errors.map((e) => <div key={e}>{e}</div>)}</div> : null}
        <div className="rts-startrow">
          <Button size="lg" icon={Play} onClick={start}>ابدأ الماتش</Button>
          <Button variant="secondary" icon={Trophy} onClick={() => setShowBoard((v) => !v)}>الانتصارات والتاريخ</Button>
        </div>

        {showBoard ? (
          <div className="rts-card">
            <h3><Trophy size={20} /> الانتصارات</h3>
            {leaderboard.length ? (
              <table className="imp-table">
                <thead><tr><th>اللاعب</th><th>فوز</th><th>ماتشات</th><th>كجاسوس</th></tr></thead>
                <tbody>
                  {leaderboard.map((p) => (
                    <tr key={p.name}><td>{p.name}</td><td>{p.wins}</td><td>{p.games}</td><td>{p.impostorWins}/{p.impostorGames}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : <p>لسه مفيش ماتشات متسجلة.</p>}
            <h4><History size={16} /> آخر الماتشات</h4>
            {store.history.slice(0, 8).map((h) => (
              <p key={h.at} className="imp-hist">
                {new Date(h.at).toLocaleDateString('ar-EG')} · {catOf(h.category).label} · «{h.word}» · {h.normalWin ? 'كشفوا الجاسوس' : 'الجاسوس كسب'} ({h.impostors.join('، ')})
              </p>
            ))}
            {store.history.length ? <Button variant="danger" size="sm" onClick={clearStats}>مسح السجل</Button> : null}
          </div>
        ) : null}
      </div>
    );
  }

  if (!g) return null;

  const shell = (children) => <div className="rts imp imp-stage">{children}</div>;

  if (view === 'dealPrivacy') {
    return shell(
      <div className="rts-card imp-center imp-privacy">
        <EyeOff size={44} />
        <p className="imp-step">دور {g.revealIdx + 1} من {g.players.length}</p>
        <h2>سلّم الموبايل لـ <span className="imp-name">{curReveal.name}</span></h2>
        <p>محدّش يبص غير {curReveal.name}. لما تبقى لوحدك اضغط الزر.</p>
        <Button size="lg" icon={Eye} onClick={() => { setRevealed(true); setView('role'); }}>أنا {curReveal.name}، وريني دوري</Button>
      </div>,
    );
  }

  if (view === 'role') {
    const imp = isImp(curReveal.id);
    return shell(
      <div className={`rts-card imp-center imp-role ${imp ? 'is-imp' : 'is-normal'}`}>
        <p className="imp-step">{curReveal.name}</p>
        {imp ? (
          <>
            <VenetianMask size={56} />
            <h2>إنت الجاسوس 🕵️</h2>
            <p>متعرفش الكلمة السرية. اسمع كلامهم واتصرف كأنك عارفها.</p>
            {st.showCategoryToImpostor ? <p className="imp-badge">التصنيف: {catOf(g.category).emoji} {catOf(g.category).label}</p> : null}
          </>
        ) : (
          <>
            <Eye size={48} />
            <p>الكلمة السرية</p>
            <h2 className="imp-word">{g.word}</h2>
            <p className="imp-badge">{catOf(g.category).emoji} {catOf(g.category).label}</p>
          </>
        )}
        <Button size="lg" variant="secondary" icon={EyeOff} onClick={nextReveal}>
          {g.revealIdx + 1 >= g.players.length ? 'اخفي وابدأ المناقشة' : 'اخفي وسلّم للّي بعدك'}
        </Button>
      </div>,
    );
  }

  if (view === 'discuss') {
    return shell(
      <div className="rts-card imp-center">
        <h3><Timer size={20} /> المناقشة</h3>
        <p>اللي يبدأ الكلام: <b className="imp-name">{g.starter}</b>. كل واحد يقول تلميحة عن الكلمة من غير ما يقولها صريحة، وحاولوا تعرفوا مين مش عارفها.</p>
        <div className={`imp-timer ${disc.left <= 10 ? 'is-low' : ''}`} role="timer" aria-live="off">{fmt(disc.left)}</div>
        <div className="rts-startrow imp-row">
          <Button variant="secondary" icon={paused ? Play : Pause} onClick={() => setPaused((v) => !v)}>{paused ? 'كمّل' : 'إيقاف مؤقت'}</Button>
          <Button variant="secondary" onClick={() => disc.add(30)}>+٣٠ ثانية</Button>
          <Button icon={Vote} onClick={goVote}>ابدأ التصويت</Button>
        </div>
        <div className="imp-chips">{g.players.map((p) => <span key={p.id} className="imp-chip">{p.name}</span>)}</div>
      </div>,
    );
  }

  if (view === 'votePrivacy') {
    return shell(
      <div className="rts-card imp-center imp-privacy">
        <EyeOff size={44} />
        <p className="imp-step">تصويت {g.voteIdx + 1} من {g.players.length}</p>
        <h2>سلّم الموبايل لـ <span className="imp-name">{curVoter.name}</span></h2>
        <p>التصويت سري. عندك {st.voting} ثانية.</p>
        <Button size="lg" icon={Vote} onClick={() => setView('vote')}>أنا {curVoter.name}، ابدأ</Button>
      </div>,
    );
  }

  if (view === 'vote') {
    return shell(
      <div className="rts-card imp-center">
        <p className="imp-step">{curVoter.name}</p>
        <h3>مين الجاسوس في رأيك؟</h3>
        <div className={`imp-timer imp-timer--sm ${voteT.left <= 5 ? 'is-low' : ''}`} role="timer">{fmt(voteT.left)}</div>
        <div className="imp-votes">
          {g.players.filter((p) => p.id !== curVoter.id).map((p) => (
            <button key={p.id} type="button" className="imp-vote" onClick={() => submitVote(p.id)}>{p.name}</button>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={() => submitVote(null)}>امتنع عن التصويت</Button>
      </div>,
    );
  }

  if (view === 'tally') {
    const t = tally(g.players, g.votes, g.impostorIds.length);
    const max = Math.max(1, ...Object.values(t.counts));
    const sorted = [...g.players].sort((a, b) => t.counts[b.id] - t.counts[a.id]);
    return shell(
      <div className="rts-card">
        <h3><Vote size={20} /> نتيجة التصويت</h3>
        <div className="imp-bars">
          {sorted.map((p) => (
            <div key={p.id} className="imp-bar">
              <span>{p.name}</span>
              <div className="rts-progressline"><span style={{ width: `${(t.counts[p.id] / max) * 100}%` }} /></div>
              <b>{t.counts[p.id]}</b>
            </div>
          ))}
        </div>
        <p>
          {t.accused.length
            ? `المتهمين: ${t.accused.map((id) => g.players.find((p) => p.id === id).name).join('، ')}`
            : 'الأصوات اتعادلت أو محدّش اتصوّت عليه: محدّش اتهم.'}
        </p>
        <Button size="lg" icon={Eye} onClick={goAfterTally}>اكشف الحقيقة</Button>
      </div>,
    );
  }

  if (view === 'guess') {
    const who = g.players.find((p) => p.id === g.queue[guessIdx]);
    return shell(
      <div className="rts-card imp-center">
        <VenetianMask size={44} />
        <h2>اتكشفت يا <span className="imp-name">{who.name}</span> 🕵️</h2>
        <p>معاك فرصة أخيرة: لو خمّنت الكلمة السرية صح، تكسب برضه. باقي اللاعيبة ما يقولوش حاجة!</p>
        <input
          className="imp-input imp-guess"
          value={guessText}
          autoFocus
          placeholder="اكتب تخمينك"
          aria-label="تخمين الكلمة السرية"
          onChange={(e) => setGuessText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && guessText.trim()) submitGuess(false); }}
        />
        <div className="rts-startrow imp-row">
          <Button disabled={!guessText.trim()} onClick={() => submitGuess(false)}>أكّد التخمين</Button>
          <Button variant="ghost" onClick={() => submitGuess(true)}>مش هخمّن</Button>
        </div>
      </div>,
    );
  }

  if (view === 'guessResult') {
    const who = g.players.find((p) => p.id === g.lastGuess.id);
    return shell(
      <div className="rts-card imp-center">
        <h2>{g.lastGuess.text ? (g.lastGuess.ok ? '🎯 تخمين صح!' : '❌ تخمين غلط') : `${who.name} اختار ما يخمّنش`}</h2>
        {g.lastGuess.text ? <p>{who.name} خمّن: «{g.lastGuess.text}»</p> : null}
        <Button size="lg" onClick={afterGuess}>كمّل</Button>
      </div>,
    );
  }

  if (view === 'final' && result) {
    const impNames = g.impostorIds.map((id) => g.players.find((p) => p.id === id).name);
    const whyGuess = result.guessedRight.length;
    return shell(
      <>
        <div className={`rts-card imp-center imp-final ${result.normalWin ? 'is-normal' : 'is-imp'}`}>
          <Trophy size={44} />
          <h2>{result.normalWin ? 'اللاعيبة كسبوا! كشفتوا الجاسوس 🎉' : 'الجاسوس كسب! 🕵️'}</h2>
          <p>
            {result.normalWin
              ? ''
              : whyGuess
                ? 'الجاسوس خمّن الكلمة صح بعد ما اتكشف.'
                : result.caught.length
                  ? 'كشفتوا جاسوس بس فاضل غيره.'
                  : 'الجاسوس فلت من الاتهام.'}
          </p>
          <div className="imp-reveal">
            <div><span>{impNames.length > 1 ? 'الجواسيس' : 'الجاسوس'}</span><b>{impNames.join('، ')}</b></div>
            <div><span>الكلمة السرية</span><b>{g.word}</b></div>
            <div><span>التصنيف</span><b>{catOf(g.category).label}</b></div>
          </div>
        </div>

        <div className="rts-card">
          <h3>نقاط الماتش</h3>
          <table className="imp-table">
            <thead><tr><th>اللاعب</th><th>الدور</th><th>صوّت لـ</th><th>نقاط</th></tr></thead>
            <tbody>
              {[...g.players].sort((a, b) => (result.points[b.id] ?? 0) - (result.points[a.id] ?? 0)).map((p) => (
                <tr key={p.id} className={result.winners.includes(p.id) ? 'is-win' : ''}>
                  <td>{p.name}{result.winners.includes(p.id) ? ' 🏆' : ''}</td>
                  <td>{isImp(p.id) ? 'جاسوس' : 'عادي'}</td>
                  <td>{g.votes[p.id] ? g.players.find((x) => x.id === g.votes[p.id]).name : '—'}</td>
                  <td>+{result.points[p.id] ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h4>مجموع الجلسة</h4>
          <div className="imp-chips">
            {sessionBoard.map((p) => <span key={p.name} className="imp-chip">{p.name}: {p.points}</span>)}
          </div>
        </div>

        <div className="rts-startrow">
          <Button size="lg" icon={RotateCcw} onClick={() => deal({ prev: g })}>ريماتش (أدوار وكلمة جديدة)</Button>
          <Button variant="secondary" icon={Shuffle} onClick={() => deal({ prev: g, keepRoles: true })}>كلمة جديدة (نفس الجواسيس)</Button>
          <Button variant="ghost" icon={ArrowLeft} onClick={() => { setView('setup'); setShowBoard(true); }}>إعدادات جديدة</Button>
        </div>
      </>,
    );
  }

  return null;
}
