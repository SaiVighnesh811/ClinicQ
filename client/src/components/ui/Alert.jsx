// Presents a short message with a color and semantic label for its alert type.
function Alert({ type = 'info', children }) {
  const labels = {
    info: 'Information',
    success: 'Success',
    warning: 'Warning',
    error: 'Error',
  }

  return (
    <div className={`alert alert-${type}`} role="alert">
      <span className="sr-only">{labels[type] || labels.info}: </span>
      {children}
    </div>
  )
}

export default Alert
