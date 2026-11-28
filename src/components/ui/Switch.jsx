export default function Switch({ checked, onChange, label, description, id }) {
  const inputId = id ?? `switch-${label.replace(/\s+/g, '-')}`;

  return (
    <label className="switch-row" htmlFor={inputId}>
      <span className="switch-row__text">
        <span className="switch-row__label">{label}</span>
        {description ? <span className="switch-row__description">{description}</span> : null}
      </span>
      <span className="switch">
        <input
          id={inputId}
          className="switch__input"
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="switch__track" aria-hidden="true">
          <span className="switch__thumb" />
        </span>
      </span>
    </label>
  );
}
