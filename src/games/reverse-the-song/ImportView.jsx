import { useMemo, useRef, useState } from 'react';
import { FileUp, FileDown, Files, Music2, Check } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { CSV_TEMPLATE, JSON_TEMPLATE, dedupe, parseCatalogText } from './importer.js';
import { downloadText } from './LibraryView.jsx';

export default function ImportView({ lib }) {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [report, setReport] = useState(null);
  const [createMissing, setCreateMissing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [songId, setSongId] = useState('');
  const [single, setSingle] = useState('');
  const bulkRef = useRef(null);
  const singleRef = useRef(null);
  const catRef = useRef(null);

  const parsed = useMemo(() => (text.trim() ? parseCatalogText(text) : null), [text]);
  const dd = useMemo(() => (parsed ? dedupe(parsed.items, lib.songs) : null), [parsed, lib.songs]);

  const readCatalogFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setText(await file.text());
  };

  const doImport = async () => {
    setBusy(true);
    try {
      setResult(await lib.importSongs(parsed.items));
      setText('');
    } finally {
      setBusy(false);
    }
  };

  const doBulk = async (e) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setReport(null);
    try {
      setReport(await lib.bulkUpload(files, { createMissing }));
    } finally {
      setBusy(false);
    }
  };

  const doSingle = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !songId) return;
    try {
      await lib.attachAudio(songId, file);
      setSingle(`اتحفظ الصوت (${file.name})`);
    } catch {
      setSingle('مقدرناش نحفظ الملف ده');
    }
  };

  return (
    <div className="rts-import">
      <section className="rts-card">
        <h3><Music2 size={18} /> استيراد كتالوج أغاني</h3>
        <p className="rts-fine">الكتالوج بيبقى بيانات بس (اسم، مطرب، نوع، سنة، صعوبة). تقدر تستورد من CSV أو JSON، والمكرر بيتتخطى تلقائي. مفيش بيانات صوت جوه الكتالوج.</p>
        <div className="rts-lib-actions">
          <Button variant="secondary" icon={FileDown} onClick={() => downloadText('playroom-songs-template.csv', CSV_TEMPLATE)}>نزّل قالب CSV</Button>
          <Button variant="secondary" icon={FileDown} onClick={() => downloadText('playroom-songs-template.json', JSON_TEMPLATE, 'application/json')}>نزّل قالب JSON</Button>
          <Button variant="secondary" icon={FileUp} onClick={() => catRef.current?.click()}>اختار ملف CSV/JSON</Button>
          <input ref={catRef} type="file" accept=".csv,.json,text/csv,application/json" hidden onChange={readCatalogFile} />
        </div>
        <textarea className="rts-textarea" dir="auto" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="أو الصق محتوى CSV/JSON هنا…" />
        {parsed ? (
          <div className="rts-preview">
            {parsed.errors.map((er, i) => <p key={i} className="rts-warn">{er}</p>)}
            <p>
              لقينا <b>{parsed.items.length}</b> أغنية صالحة · جديدة <b>{dd.fresh.length}</b> · مكررة <b>{dd.duplicates}</b>
            </p>
            <Button icon={Check} onClick={doImport} disabled={busy || dd.fresh.length === 0}>ضيف {dd.fresh.length} أغنية للمكتبة</Button>
          </div>
        ) : null}
        {result ? <p className="rts-note" role="status">اتضاف {result.added} أغنية، واتخطينا {result.duplicates} مكررة.</p> : null}
      </section>

      <section className="rts-card">
        <h3><Files size={18} /> رفع ملفات صوت</h3>
        <p className="rts-fine">الصوت بيتخزن في IndexedDB على جهازك بس. بيقبل أي صيغة المتصفح بيدعمها (MP3 وWAV وOGG وM4A…).</p>
        <div className="rts-subcard">
          <h4>رفع جماعي</h4>
          <p className="rts-fine">اسم الملف بيتطابق مع اسم الأغنية (أو «المطرب - الأغنية»). اللي ملوش تطابق بيتعمله أغنية جديدة تقدر تعدّلها بعدين.</p>
          <label className="rts-check"><input type="checkbox" checked={createMissing} onChange={(e) => setCreateMissing(e.target.checked)} /> اعمل أغنية جديدة للملفات اللي ملهاش تطابق</label>
          <Button icon={Files} onClick={() => bulkRef.current?.click()} disabled={busy}>{busy ? 'بيرفع…' : 'اختار ملفات كتير'}</Button>
          <input ref={bulkRef} type="file" multiple accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus" hidden onChange={doBulk} />
          {report ? (
            <ul className="rts-report" role="status">
              <li>اتطابق مع أغاني موجودة: <b>{report.matched.length}</b></li>
              <li>أغاني جديدة اتعملت: <b>{report.created.length}</b></li>
              <li>من غير تطابق (اتتخطت): <b>{report.unmatched.length}</b></li>
              {report.failed.length ? <li className="rts-warn">فشلت: {report.failed.join('، ')}</li> : null}
            </ul>
          ) : null}
        </div>
        <div className="rts-subcard">
          <h4>رفع ملف لأغنية معينة</h4>
          <div className="rts-single">
            <select value={songId} onChange={(e) => setSongId(e.target.value)} aria-label="اختار الأغنية">
              <option value="">اختار الأغنية…</option>
              {lib.songs.map((s) => (
                <option key={s.id} value={s.id}>{s.title}{s.artist ? ` — ${s.artist}` : ''}{lib.uploadedIds.has(s.id) ? ' ✓' : ''}</option>
              ))}
            </select>
            <Button icon={FileUp} disabled={!songId} onClick={() => singleRef.current?.click()}>اختار الملف</Button>
            <input ref={singleRef} type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus" hidden onChange={doSingle} />
          </div>
          {single ? <p className="rts-note" role="status">{single}</p> : null}
        </div>
      </section>
    </div>
  );
}
