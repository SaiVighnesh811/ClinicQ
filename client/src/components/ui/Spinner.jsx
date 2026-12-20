// Displays an accessible animated indicator while content is loading.
function Spinner({ label = 'Loading...' }) {
  return (
    <span className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export default Spinner
