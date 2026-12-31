import { keepReceived } from '@/services/dua-share';
import { isDuaLink } from '@/utils/dua-link';

/** Every address that opens the app comes here first. A shared dua waits until the app is ready; see use-received-dua. */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (!isDuaLink(path) && !/^(content|file):/i.test(path)) return path;
  keepReceived(path);
  // Start normally, or stay on the open screen: an empty path goes nowhere.
  return initial ? '/' : '';
}
