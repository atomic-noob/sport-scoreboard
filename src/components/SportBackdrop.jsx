import SportIcon from './SportIcon'

// Faint sport icons scattered behind the page. Decorative only.
const ITEMS = [
  ['basketball', '4%', '8%', 84, -12],
  ['volleyball', '82%', '6%', 70, 14],
  ['badminton', '60%', '22%', 64, -18],
  ['tennis', '8%', '34%', 72, 10],
  ['pickleball', '90%', '40%', 88, -8],
  ['tabletennis', '34%', '48%', 60, 16],
  ['basketball3x3', '72%', '62%', 76, -14],
  ['volleyball', '12%', '70%', 90, 12],
  ['badminton', '48%', '80%', 68, -10],
  ['tennis', '88%', '88%', 66, 18],
  ['pickleball', '26%', '92%', 62, -16],
]

export default function SportBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden text-emerald-500/[0.2]" aria-hidden="true">
      {ITEMS.map(([sport, left, top, size, rot], i) => (
        <SportIcon
          key={i}
          sport={sport}
          strokeWidth={1.2}
          className="absolute"
          style={{ left, top, width: size, height: size, transform: `rotate(${rot}deg)` }}
        />
      ))}
    </div>
  )
}
