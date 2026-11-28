import { useCallback, useEffect, useRef, useState } from 'react';
import { SEED_SONGS, SEED_VERSION } from './catalogSeed.js';
import { deleteAudio, deleteSong, getAllSongs, getAudioKeys, putAudio, putSong, putSongs } from './db.js';
import { ENABLE_APPLE_PREVIEWS } from './config.js';
import { cleanSongInput, dedupe, guessFromFileName, matchFileToSong } from './importer.js';
import { readJSON, writeJSON } from '../../lib/storage.js';

const SEED_KEY = 'playroom:reverse-the-song:seed-version';

function newId() {
  return `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function seedRecords() {
  return SEED_SONGS.map((s) => ({
    id: `s-${s.trackId}`,
    title: s.title,
    artist: s.artist,
    genre: s.genre,
    year: s.year,
    difficulty: s.difficulty,
    clue: '',
    aliases: s.aliases || '',
    cover: s.cover || '',
    source: s.source,
    previewPath: s.previewPath || '',
    origin: 'seed',
  }));
}

/** حالة المكتبة كلها: الأغاني من IndexedDB + مين عنده ملف صوت مرفوع. */
export function useLibrary() {
  const [songs, setSongs] = useState([]);
  const [uploadedIds, setUploadedIds] = useState(() => new Set());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    const [all, keys] = await Promise.all([getAllSongs(), getAudioKeys()]);
    if (!mounted.current) return;
    all.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0) || a.title.localeCompare(b.title, 'ar'));
    setSongs(all);
    setUploadedIds(new Set(keys));
  }, []);

  useEffect(() => {
    mounted.current = true;
    (async () => {
      try {
        if (readJSON(SEED_KEY, 0) < SEED_VERSION && SEED_SONGS.length) {
          const existing = await getAllSongs();
          const have = new Set(existing.map((s) => s.id));
          const fresh = seedRecords().filter((s) => !have.has(s.id));
          await putSongs(fresh.map((s, i) => ({ ...s, createdAt: i })));
          writeJSON(SEED_KEY, SEED_VERSION);
        }
        await refresh();
      } catch (e) {
        if (mounted.current) setError(e.message || String(e));
      } finally {
        if (mounted.current) setReady(true);
      }
    })();
    return () => {
      mounted.current = false;
    };
  }, [refresh]);

  const hasAudio = useCallback(
    (song) => uploadedIds.has(song.id) || Boolean(ENABLE_APPLE_PREVIEWS && song.previewPath) || Boolean(song.soundcloudUrl),
    [uploadedIds],
  );

  const addSong = useCallback(
    async (input) => {
      const clean = cleanSongInput(input);
      const rec = { ...clean, id: newId(), origin: 'user', createdAt: Date.now() };
      await putSong(rec);
      await refresh();
      return rec;
    },
    [refresh],
  );

  const updateSong = useCallback(
    async (id, input) => {
      const current = songs.find((s) => s.id === id);
      if (!current) return;
      await putSong({ ...current, ...cleanSongInput({ ...current, ...input }) });
      await refresh();
    },
    [songs, refresh],
  );

  const removeSong = useCallback(
    async (id) => {
      await deleteSong(id);
      await refresh();
    },
    [refresh],
  );

  const importSongs = useCallback(
    async (items) => {
      const { fresh, duplicates } = dedupe(items, songs);
      const base = Date.now();
      await putSongs(fresh.map((s, i) => ({ ...s, id: newId(), origin: 'user', createdAt: base + i })));
      await refresh();
      return { added: fresh.length, duplicates };
    },
    [songs, refresh],
  );

  const attachAudio = useCallback(
    async (songId, file) => {
      await putAudio(songId, file, file.name);
      await refresh();
    },
    [refresh],
  );

  const detachAudio = useCallback(
    async (songId) => {
      await deleteAudio(songId);
      await refresh();
    },
    [refresh],
  );

  /** رفع جماعي: بيطابق بالاسم، ولو مفيش تطابق بيعمل أغنية جديدة (لو createMissing). */
  const bulkUpload = useCallback(
    async (files, { createMissing }) => {
      const report = { matched: [], created: [], unmatched: [], failed: [] };
      let pool = [...songs];
      const used = new Set();
      for (const file of files) {
        try {
          if (file.type && !file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|flac|opus|webm)$/i.test(file.name)) {
            report.failed.push(file.name);
            continue;
          }
          const candidates = pool.filter((s) => !used.has(s.id));
          const match = matchFileToSong(file.name, candidates);
          if (match) {
            await putAudio(match.id, file, file.name);
            used.add(match.id);
            report.matched.push({ file: file.name, title: match.title });
          } else if (createMissing) {
            const g = guessFromFileName(file.name);
            const rec = { ...cleanSongInput({ ...g, difficulty: 'medium' }), id: newId(), origin: 'user', createdAt: Date.now() };
            await putSong(rec);
            await putAudio(rec.id, file, file.name);
            used.add(rec.id);
            pool = [...pool, rec];
            report.created.push({ file: file.name, title: rec.title });
          } else report.unmatched.push(file.name);
        } catch {
          report.failed.push(file.name);
        }
      }
      await refresh();
      return report;
    },
    [songs, refresh],
  );

  return { songs, ready, error, hasAudio, uploadedIds, addSong, updateSong, removeSong, importSongs, attachAudio, detachAudio, bulkUpload, refresh };
}
