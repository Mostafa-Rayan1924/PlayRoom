const TONES = ['neutral', 'accent', 'soon', 'easy', 'medium', 'hard'];

export default function Badge({ tone = 'neutral', icon: Icon, children, className = '' }) {
  return (
    <span className={`badge badge--${TONES.includes(tone) ? tone : 'neutral'} ${className}`.trim()}>
      {Icon ? <Icon size={13} aria-hidden="true" /> : null}
      <span>{children}</span>
    </span>
  );
}
