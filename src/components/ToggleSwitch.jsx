export default function ToggleSwitch({ checked = false, onChange, disabled = false }) {
  return (
    <label
      className="sa-toggle"
      style={{ opacity: disabled ? 0.45 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <span className="sa-toggle-slider" />
    </label>
  )
}
