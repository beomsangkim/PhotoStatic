import type { BeforeSendEvent } from '@vercel/analytics/react'

/** Visit stats only: the share link's #c= hash holds card numbers, so hash and query never leave the browser. */
export function stripPrivateUrl<E extends BeforeSendEvent>(event: E): E {
  const u = new URL(event.url)
  u.hash = ''
  u.search = ''
  return { ...event, url: u.toString() }
}
