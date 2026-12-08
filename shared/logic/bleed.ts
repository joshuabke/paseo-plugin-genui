/** Splits the wanted extra width across both sides, centered while each side has room. */
export function bleedMargins(want: number, room: { left: number; right: number }) {
  const left = Math.min(room.left, Math.max(want / 2, want - room.right));
  const right = Math.min(room.right, want - left);
  return { left: Math.max(0, Math.floor(left)), right: Math.max(0, Math.floor(right)) };
}
