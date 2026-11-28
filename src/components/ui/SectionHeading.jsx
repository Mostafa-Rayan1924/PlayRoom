export default function SectionHeading({ eyebrow, title, description, action, id }) {
  return (
    <div className="section-heading">
      <div className="section-heading__text">
        {eyebrow ? <span className="section-heading__eyebrow">{eyebrow}</span> : null}
        <h2 className="section-heading__title" id={id}>
          {title}
        </h2>
        {description ? <p className="section-heading__description">{description}</p> : null}
      </div>
      {action ? <div className="section-heading__action">{action}</div> : null}
    </div>
  );
}
