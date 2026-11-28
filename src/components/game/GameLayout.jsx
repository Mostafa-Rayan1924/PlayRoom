import GameHeader from './GameHeader.jsx';

/**
 * شكل موحّد لأي شاشة لعبة: هيدر + مساحة اللعب + شريط جانبي اختياري.
 * لما نضيف لعب فعلي، بنغيّر اللي جوه المساحة بس.
 */
export default function GameLayout({ game, children, sidebar }) {
  return (
    <div className="game-page container">
      <GameHeader game={game} />
      <div className={`game-layout ${sidebar ? '' : 'game-layout--wide'}`.trim()}>
        <div className="game-layout__main">{children}</div>
        {sidebar ? <aside className="game-layout__side">{sidebar}</aside> : null}
      </div>
    </div>
  );
}
