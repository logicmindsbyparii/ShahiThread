
export function Loader({ done, progress }: { done: boolean; progress: number }) {
  const shown = done ? 100 : Math.min(Math.round(progress), 99)
  return (
    <div className={`loader text-shahi ${done ? 'done' : ''}`} role="progressbar" aria-label="Loading Shahi Thread" aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown} aria-hidden={done}>
      <span className="mark w-40" />
      <div className="h-[2px] w-40 bg-shahi/20">
        <div className="h-full origin-left bg-shahi transition-transform duration-300" style={{ transform: `scaleX(${shown / 100})` }} />
      </div>
    </div>
  )
}
