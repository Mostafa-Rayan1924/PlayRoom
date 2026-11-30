import { useEffect } from 'react';
import { Info } from 'lucide-react';
import ComingSoon from '../components/game/ComingSoon.jsx';
import GameLayout from '../components/game/GameLayout.jsx';
import ScoreDisplay from '../components/ui/ScoreDisplay.jsx';
import { useStats } from '../context/StatsContext.jsx';
import { getCategory, getDifficulty, getGameById } from '../data/games.js';
import { formatRelative } from '../lib/format.js';
import NotFoundPage from './NotFoundPage.jsx';
import ReverseTheSong from '../games/reverse-the-song/ReverseTheSong.jsx';
import Impostor from '../games/impostor/Impostor.jsx';
import HigherOrLower from '../games/higher-or-lower/HigherOrLower.jsx';
import MemoryGrid from '../games/memory-grid/MemoryGrid.jsx';
import DontTouchTheRed from '../games/dont-touch-the-red/DontTouchTheRed.jsx';
import EmojiMovie from '../games/emoji-movie/EmojiMovie.jsx';
import WhatsTheIntruder from '../games/whats-the-intruder/WhatsTheIntruder.jsx';
import WhoAmI from '../games/who-am-i/WhoAmI.jsx';
import FactOrFiction from '../games/fact-or-fiction/FactOrFiction.jsx';
import CouplesQuestions from '../games/couples-questions/CouplesQuestions.jsx';
import FlagsQuiz from '../games/flags-quiz/FlagsQuiz.jsx';
import CouplesMatch from '../games/couples-match/CouplesMatch.jsx';
import EgyptFootball from '../games/egypt-football/EgyptFootball.jsx';
import FootballCareer from '../games/football-career/FootballCareer.jsx';
import Game2048 from '../games/game-2048/Game2048.jsx';
import WordleAr from '../games/wordle-ar/WordleAr.jsx';
import Minesweeper from '../games/minesweeper/Minesweeper.jsx';
import MathRush from '../games/math-rush/MathRush.jsx';
import MiniArcade from '../games/mini-arcade/MiniArcade.jsx';
import PasswordGame from '../games/password-game/PasswordGame.jsx';

export default function GamePage({ gameId }) {
  const game = getGameById(gameId);
  const { visitGame, gameStats } = useStats();
  const gameIdSafe = game?.id;

  // فتح شاشة اللعبة بيتسجل في "لعبتها قريب"
  useEffect(() => {
    if (gameIdSafe) visitGame(gameIdSafe);
  }, [gameIdSafe, visitGame]);

  if (!game) return <NotFoundPage />;

  const stats = gameStats(game.id);
  const category = getCategory(game.category);
  const difficulty = getDifficulty(game.difficulty);

  const sidebar = (
    <>
      <div className="side-panel">
        <ScoreDisplay
          score={stats.bestScore}
          hint={stats.plays > 0 ? `${stats.plays} جولة` : 'لسه ما اتلعبتش'}
        />

        <dl className="detail-list">
          <div className="detail-list__row">
            <dt>النوع</dt>
            <dd>{category.label}</dd>
          </div>
          <div className="detail-list__row">
            <dt>الصعوبة</dt>
            <dd>{difficulty.label}</dd>
          </div>
          <div className="detail-list__row">
            <dt>اللاعبين</dt>
            <dd>{game.players}</dd>
          </div>
          <div className="detail-list__row">
            <dt>مدة الجولة</dt>
            <dd>{game.duration}</dd>
          </div>
          <div className="detail-list__row">
            <dt>آخر مرة</dt>
            <dd>{formatRelative(stats.lastPlayedAt)}</dd>
          </div>
        </dl>
      </div>

      <div className="side-note">
        <Info size={16} aria-hidden="true" />
        <p>
          كل حاجة بتتحفظ على المتصفح بتاعك. مسح الإحصائيات من الإعدادات بيمسح النتايج بس، مش الألعاب.
        </p>
      </div>
    </>
  );

  return (
    <GameLayout game={game} sidebar={sidebar}>
      {game.id === 'reverse-the-song' ? (
        <ReverseTheSong />
      ) : game.id === 'impostor' ? (
        <Impostor />
      ) : game.id === 'higher-or-lower' ? (
        <HigherOrLower />
      ) : game.id === 'memory-grid' ? (
        <MemoryGrid />
      ) : game.id === 'dont-touch-the-red' ? (
        <DontTouchTheRed />
      ) : game.id === 'emoji-movie-challenge' ? (
        <EmojiMovie />
      ) : game.id === 'whats-the-intruder' ? (
        <WhatsTheIntruder />
      ) : game.id === 'who-am-i' ? (
        <WhoAmI />
      ) : game.id === 'fact-or-fiction' ? (
        <FactOrFiction />
      ) : game.id === 'couples-question-bank' ? (
        <CouplesQuestions />
      ) : game.id === 'flags-quiz' ? (
        <FlagsQuiz />
      ) : game.id === 'couples-match' ? (
        <CouplesMatch />
      ) : game.id === 'password-game' ? (
        <PasswordGame />
      ) : game.id === 'egypt-football' ? (
        <EgyptFootball />
      ) : game.id === 'football-career' ? (
        <FootballCareer />
      ) : game.id === 'game-2048' ? (
        <Game2048 />
      ) : game.id === 'wordle-ar' ? (
        <WordleAr />
      ) : game.id === 'minesweeper' ? (
        <Minesweeper />
      ) : game.id === 'math-rush' ? (
        <MathRush />
      ) : game.id === 'mini-arcade' ? (
        <MiniArcade />
      ) : (
        <ComingSoon game={game} />
      )}
    </GameLayout>
  );
}
