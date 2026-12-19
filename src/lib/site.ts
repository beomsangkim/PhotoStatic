/** Creator credit shown in the app footer and on the story card. */
export const CREATOR_HANDLE = 'pic_beom'
export const CREATOR_URL = `https://www.instagram.com/${CREATOR_HANDLE}/`
/** Builds with VITE_HIDE_CREDIT=1 (the community-share site) leave the credit out everywhere. */
export const SHOW_CREDIT = import.meta.env?.VITE_HIDE_CREDIT !== '1'
