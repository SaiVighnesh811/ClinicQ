// Shows the ClinicQ medical mark and wordmark without loading an external image.
function Logo({ className = '' }) {
  return (
    <span className={`logo ${className}`.trim()}>
      <svg
        className="logo-mark"
        viewBox="0 0 40 40"
        role="img"
        aria-label="ClinicQ"
      >
        <rect width="40" height="40" rx="12" fill="#0f766e" />
        <path
          d="M17 8h6v9h9v6h-9v9h-6v-9H8v-6h9z"
          fill="#fff"
        />
      </svg>
      <span className="logo-word">ClinicQ</span>
    </span>
  )
}

export default Logo
