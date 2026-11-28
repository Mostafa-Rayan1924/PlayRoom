import { useMemo, useState } from 'react';
import { BarChart3, RotateCcw, Trash2 } from 'lucide-react';
import StatsStrip from '../components/dashboard/StatsStrip.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Modal from '../components/ui/Modal.jsx';
import { useStats } from '../context/StatsContext.jsx';
import { GAMES, getCategory } from '../data/games.js';
import { formatDateTime, formatNumber, formatRelative } from '../lib/format.js';
import { getPlayedGamesCount } from '../lib/stats.js';

export default function StatsPage() {
  const { stats, resetStats } = useStats();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const playedGames = useMemo(() => getPlayedGamesCount(stats), [stats]);
  const hasData = stats.totalPlays > 0 || stats.recent.length > 0;

  const handleReset = () => {
    resetStats();
    setConfirmOpen(false);
  };

  return (
    <div className="container page">
      <header className="page-header">
        <span className="page-header__eyebrow">
          <BarChart3 size={14} aria-hidden="true" />
          سجلّك في بلايروم
        </span>
        <h1 className="page-header__title">الإحصائيات</h1>
        <p className="page-header__description">
          كل رقم هنا محفوظ على جهازك. {stats.lastPlayedAt ? `آخر نشاط: ${formatDateTime(stats.lastPlayedAt)}.` : 'لسه مفيش نشاط مسجّل.'}
        </p>
      </header>

      <StatsStrip
        totalGames={GAMES.length}
        availableGames={GAMES.filter((g) => g.playable).length}
        totalPlays={stats.totalPlays}
        bestScore={stats.bestScore}
      />

      {!hasData ? (
        <EmptyState
          icon={BarChart3}
          title="لسه مفيش أرقام"
          description="افتح أي لعبة من الداشبورد وهتلاقيها هنا. الجولات والنتايج هتتسجل أول ما اللعب يتفعّل."
          action={
            <Button as="a" href="#/games" size="sm" variant="secondary">
              روح لمكتبة الألعاب
            </Button>
          }
        />
      ) : null}

      <section className="panel" aria-labelledby="per-game-title">
        <div className="panel__head">
          <div>
            <h2 className="panel__title" id="per-game-title">
              لعبة بلعبة
            </h2>
            <p className="panel__description">
              {playedGames > 0
                ? `لعبت ${playedGames} لعبة من ${GAMES.length}.`
                : `كل الـ ${GAMES.length} ألعاب لسه في الانتظار.`}
            </p>
          </div>
          <Badge tone="accent">محفوظ على الجهاز</Badge>
        </div>

        <div className="table-wrap">
          <table className="stats-table">
            <thead>
              <tr>
                <th scope="col">اللعبة</th>
                <th scope="col">النوع</th>
                <th scope="col">جولات</th>
                <th scope="col">أفضل نتيجة</th>
                <th scope="col">آخر مرة</th>
              </tr>
            </thead>
            <tbody>
              {GAMES.map((game) => {
                const entry = stats.perGame[game.id] ?? {};
                const Icon = game.icon;
                return (
                  <tr key={game.id}>
                    <th scope="row">
                      <a className="stats-table__game" href={`#/games/${game.id}`}>
                        <span
                          className="stats-table__icon"
                          style={{ '--accent-a': game.accent[0], '--accent-b': game.accent[1] }}
                          aria-hidden="true"
                        >
                          <Icon size={16} />
                        </span>
                        <span>{game.title}</span>
                      </a>
                    </th>
                    <td>{getCategory(game.category).label}</td>
                    <td>{formatNumber(entry.plays ?? 0)}</td>
                    <td>{Number.isFinite(entry.bestScore) ? formatNumber(entry.bestScore) : '—'}</td>
                    <td>{entry.lastPlayedAt ? formatRelative(entry.lastPlayedAt) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel panel--danger" aria-labelledby="reset-title">
        <div className="panel__head">
          <div>
            <h2 className="panel__title" id="reset-title">
              مسح الإحصائيات
            </h2>
            <p className="panel__description">
              بيمسح كل الجولات والنتايج وآخر الألعاب اللي فتحتها. الإعدادات بتفضل زي ما هي.
            </p>
          </div>
          <Button variant="danger" icon={Trash2} onClick={() => setConfirmOpen(true)}>
            امسح كل الإحصائيات
          </Button>
        </div>
      </section>

      <Modal
        open={confirmOpen}
        title="متأكد إنك عايز تمسح كل الإحصائيات؟"
        description="الخطوة دي مش بترجع تاني. النتايج وآخر الألعاب هتتشال من المتصفح."
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)} icon={RotateCcw}>
              إلغاء
            </Button>
            <Button variant="danger" onClick={handleReset} icon={Trash2}>
              امسح الكل
            </Button>
          </>
        }
      />
    </div>
  );
}
