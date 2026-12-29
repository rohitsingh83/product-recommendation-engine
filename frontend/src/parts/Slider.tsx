type Props = { label: string; low: string; high: string; value: number; onChange: (value: number) => void };

export const Slider = ({ label, low, high, value, onChange }: Props) => (
  <label className="slider">
    <span className="slider-label">{label}</span>
    <input
      type="range" min="0" max="100" step="5" value={Math.round(value * 100)}
      aria-valuetext={`${Math.round(value * 100)} out of 100`} onChange={(e) => onChange(Number(e.target.value) / 100)}
    />
    <span className="slider-ends note"><span>{low}</span><span>{high}</span></span>
  </label>
);
