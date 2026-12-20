// Lets people reveal a password briefly while keeping the input's normal props.
import { useState } from 'react'

function PasswordInput({ className = '', ...inputProps }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="password-field">
      <input
        {...inputProps}
        className={className}
        type={visible ? 'text' : 'password'}
      />
      <button
        className="btn btn-ghost btn-sm password-toggle"
        type="button"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}

export default PasswordInput
