const VARIANTS = ['primary', 'secondary', 'ghost', 'danger'];
const SIZES = ['sm', 'md', 'lg'];

/**
 * زرار واحد لكل الموقع. لو اتبعتله href بيتحول للينك بنفس الشكل.
 */
export default function Button({
  as,
  href,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconAfter: IconAfter,
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...rest
}) {
  const Tag = as ?? (href ? 'a' : 'button');
  const classes = [
    'btn',
    `btn--${VARIANTS.includes(variant) ? variant : 'primary'}`,
    `btn--${SIZES.includes(size) ? size : 'md'}`,
    fullWidth ? 'btn--full' : '',
    !children ? 'btn--icon-only' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag
      className={classes}
      href={Tag === 'a' ? href : undefined}
      type={Tag === 'button' ? type : undefined}
      {...rest}
    >
      {Icon ? <Icon className="btn__icon" size={18} aria-hidden="true" /> : null}
      {children ? <span className="btn__label">{children}</span> : null}
      {IconAfter ? <IconAfter className="btn__icon" size={18} aria-hidden="true" /> : null}
    </Tag>
  );
}
