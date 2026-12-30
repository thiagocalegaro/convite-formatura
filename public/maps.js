export function isMapsUrl(value) {
  if (typeof value !== 'string' || value.length > 4096) return false
  try {
    const u = new URL(value)
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false
    return u.hostname === 'maps.app.goo.gl' && u.pathname.length > 1 ||
      u.hostname === 'goo.gl' && u.pathname.startsWith('/maps/') ||
      /^maps\.google\.com(\.br)?$/.test(u.hostname) ||
      /^(www\.)?google\.com(\.br)?$/.test(u.hostname) && /^\/maps(\/|$)/.test(u.pathname)
  } catch { return false }
}
