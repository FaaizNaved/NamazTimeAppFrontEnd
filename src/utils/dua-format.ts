/** "17:05" -> "5:05 PM" */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const meridiem = hours >= 12 ? 'PM' : 'AM';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${meridiem}`;
}

export function toTimeString(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * Finds the web link in whatever was pasted. Sharing from Instagram or
 * Facebook often copies a sentence with the link inside it.
 * Returns '' when there is no usable link.
 */
export function extractLink(input: string): string {
  const match = input.match(/https?:\/\/[^\s<>"]+/i);
  if (match) return match[0];
  const bare = input.trim();
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(bare) ? `https://${bare}` : '';
}

export function linkSource(link: string): string {
  const host = link.match(/^https?:\/\/([^/?#]+)/i)?.[1]?.toLowerCase() ?? '';
  const isHost = (domain: string) => host === domain || host.endsWith(`.${domain}`);
  if (isHost('instagram.com')) return 'Instagram';
  if (isHost('youtube.com') || isHost('youtu.be')) return 'YouTube';
  if (isHost('facebook.com') || isHost('fb.watch')) return 'Facebook';
  if (isHost('tiktok.com')) return 'TikTok';
  return host.replace(/^www\./, '') || 'Link';
}
