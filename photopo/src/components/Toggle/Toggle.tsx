import './Toggle.scss';

interface ToggleProps {
  on: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

/** 공용 토글 스위치 (46×27, 핑크) */
function Toggle({ on, onChange, label }: ToggleProps) {
  return (
    <button
      type="button"
      className={`toggle${on ? ' toggle--on' : ''}`}
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
    >
      <span className="toggle__knob" />
    </button>
  );
}

export default Toggle;
