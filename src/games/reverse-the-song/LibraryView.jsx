import { useMemo, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, Music, Upload, Search, Download, Play } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { songsToCSV } from './importer.js';
import { previewUploaded } from './audio.js';
import { TARGET_SONG_COUNT } from './importer.js';
import { ENABLE_APPLE_PREVIEWS } from './config.js';

const DIFF_LABEL = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const EMPTY = { title: '', artist: '', genre: '', year: '', difficulty: 'medium', clue: '', aliases: '' };

export function downloadText(name, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function audioStatus(song, lib) {
  if (lib.uploadedIds.has(song.id)) return { id: 'upload', label: 'ملف مرفوع' };
  if (song.soundcloudUrl) return { id: 'stream', label: 'ستريم' };
  if (ENABLE_APPLE_PREVIEWS && song.previewPath) return { id: 'preview', label: 'معاينة Apple' };
  return { id: 'missing', label: 'محتاجة صوت' };
}

export default function LibraryView({ lib, onNav }) {
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // {id|null, form}
  const [confirmDel, setConfirmDel] = useState(null);
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);
  const targetRef = useRef(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return lib.songs.filter((s) => {
      const st = audioStatus(s, lib).id;
      if (filter === 'ready' && st === 'missing') return false;
      if (filter === 'missing' && st !== 'missing') return false;
      if (needle && !`${s.title} ${s.artist} ${s.genre}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [lib, filter, q]);

  const total = lib.songs.length;
  const ready = lib.songs.filter((s) => audioStatus(s, lib).id !== 'missing').length;

  const save = async () => {
    const f = editing.form;
    if (!f.title.trim()) return;
    if (editing.id) await lib.updateSong(editing.id, f);
    else await lib.addSong(f);
    setEditing(null);
  };

  const pickFor = (song) => {
    targetRef.current = song;
    fileRef.current?.click();
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !targetRef.current) return;
    try {
      await lib.attachAudio(targetRef.current.id, file);
      setMsg(`اتربط الصوت بـ «${targetRef.current.title}»`);
    } catch {
      setMsg('مقدرناش نحفظ الملف ده');
    }
  };

  const f = editing?.form;
  const set = (k) => (e) => setEditing((c) => ({ ...c, form: { ...c.form, [k]: e.target.value } }));

  return (
    <div className="rts-library">
      <section className="rts-card">
        <div className="rts-lib-top">
          <div>
            <h3>مكتبة الأغاني</h3>
            <p className="rts-fine">{total} أغنية · {ready} ليها صوت · {total - ready} محتاجة صوت · الهدف {TARGET_SONG_COUNT} أغنية</p>
          </div>
          <div className="rts-lib-actions">
            <Button icon={Plus} onClick={() => setEditing({ id: null, form: { ...EMPTY } })}>أغنية جديدة</Button>
            <Button variant="secondary" icon={Upload} onClick={() => onNav('import')}>استيراد ورفع</Button>
            <Button variant="ghost" icon={Download} onClick={() => downloadText('playroom-songs.csv', songsToCSV(lib.songs))} disabled={!total}>تصدير CSV</Button>
          </div>
        </div>
        <div className="rts-progressline" aria-label="التقدم ناحية 500 أغنية">
          <span style={{ width: `${Math.min(100, (total / TARGET_SONG_COUNT) * 100)}%` }} />
        </div>
        <div className="rts-lib-filters">
          <div className="rts-seg">
            {[['all', 'الكل'], ['ready', 'ليها صوت'], ['missing', 'محتاجة صوت']].map(([id, label]) => (
              <button key={id} type="button" className={`rts-seg__btn ${filter === id ? 'is-on' : ''}`} onClick={() => setFilter(id)}>{label}</button>
            ))}
          </div>
          <label className="rts-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر باسم الأغنية أو المطرب" /></label>
        </div>
        {msg ? <p className="rts-note" role="status">{msg}</p> : null}
        <input ref={fileRef} type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus" hidden onChange={onFile} />

        {total === 0 ? (
          <div className="rts-empty"><Music size={28} /><p>المكتبة فاضية. ضيف أغنية أو استورد كتالوج.</p></div>
        ) : (
          <div className="rts-table-wrap">
            <table className="rts-table rts-table--lib">
              <thead><tr><th>الأغنية</th><th>المطرب</th><th>النوع</th><th>السنة</th><th>الصعوبة</th><th>الصوت</th><th /></tr></thead>
              <tbody>
                {rows.slice(0, 300).map((s) => {
                  const st = audioStatus(s, lib);
                  return (
                    <tr key={s.id}>
                      <td className="rts-td-title">{s.title}</td>
                      <td>{s.artist || '—'}</td>
                      <td>{s.genre || '—'}</td>
                      <td>{s.year ?? '—'}</td>
                      <td>{DIFF_LABEL[s.difficulty]}</td>
                      <td><span className={`rts-pill rts-pill--${st.id}`}>{st.label}</span></td>
                      <td className="rts-td-actions">
                        {st.id === 'upload' ? <Button size="sm" variant="ghost" icon={Play} aria-label="معاينة" onClick={() => previewUploaded(s).catch(() => setMsg('الملف ده مش بيشتغل'))} /> : null}
                        <Button size="sm" variant="secondary" icon={Upload} onClick={() => pickFor(s)}>{st.id === 'upload' ? 'بدّل' : 'ارفع'}</Button>
                        {st.id === 'upload' ? <Button size="sm" variant="ghost" onClick={() => lib.detachAudio(s.id)}>شيل الصوت</Button> : null}
                        <Button size="sm" variant="ghost" icon={Pencil} aria-label="عدّل" onClick={() => setEditing({ id: s.id, form: { ...EMPTY, ...s, year: s.year ?? '' } })} />
                        <Button size="sm" variant="ghost" icon={Trash2} aria-label="امسح" onClick={() => setConfirmDel(s)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length > 300 ? <p className="rts-fine">بيظهر أول 300 نتيجة. استخدم البحث للباقي.</p> : null}
            {rows.length === 0 ? <p className="rts-fine">مفيش نتايج.</p> : null}
          </div>
        )}
      </section>

      <Modal
        open={Boolean(editing)}
        title={editing?.id ? 'تعديل أغنية' : 'أغنية جديدة'}
        onClose={() => setEditing(null)}
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>إلغاء</Button><Button onClick={save} disabled={!f?.title.trim()}>حفظ</Button></>}
      >
        {f ? (
          <div className="rts-form">
            <label>اسم الأغنية *<input value={f.title} onChange={set('title')} /></label>
            <label>المطرب<input value={f.artist} onChange={set('artist')} /></label>
            <label>النوع<input value={f.genre} onChange={set('genre')} placeholder="مهرجان، راب، بوب…" /></label>
            <label>سنة الإصدار<input value={f.year} onChange={set('year')} inputMode="numeric" /></label>
            <label>الصعوبة
              <select value={f.difficulty} onChange={set('difficulty')}>
                <option value="easy">سهل</option><option value="medium">متوسط</option><option value="hard">صعب</option>
              </select>
            </label>
            <label>تلميح (اختياري)<input value={f.clue} onChange={set('clue')} /></label>
            <label>أسماء تانية مقبولة (افصل بـ |)<input value={f.aliases} onChange={set('aliases')} /></label>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(confirmDel)}
        title="تمسح الأغنية؟"
        description={confirmDel ? `«${confirmDel.title}» والصوت المرفوع بتاعها هيتمسحوا من المتصفح.` : ''}
        onClose={() => setConfirmDel(null)}
        footer={<><Button variant="ghost" onClick={() => setConfirmDel(null)}>لأ</Button><Button variant="danger" onClick={async () => { await lib.removeSong(confirmDel.id); setConfirmDel(null); }}>امسح</Button></>}
      />
    </div>
  );
}
