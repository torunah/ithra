// Called only on load, import, wake or return to a hidden tab.
// Always consume the timestamp, even if the player reached the cap.
export function catchUp(state,now,advance) {
  const away=Math.max(0,now-state.savedAt)
  const applied=Math.min(away,state.options.cap*3600000)
  state.savedAt=now
  if(!state.running) return null
  const gain=advance(applied)
  return {away,applied,gain}
}
