// Keeps empty screens readable with a title and optional supporting content.
function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {children && <div>{children}</div>}
    </div>
  )
}

export default EmptyState
