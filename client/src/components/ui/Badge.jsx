// Adds a compact semantic label using one of the shared badge variants.
function Badge({ variant = 'neutral', children }) {
  return <span className={`badge badge-${variant}`}>{children}</span>
}

export default Badge
