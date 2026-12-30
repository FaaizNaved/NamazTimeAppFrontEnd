const HASHTAG = /#[^\s#]+/g;

/** What a post's public page says about itself. Empty strings when unknown. */
export interface LinkPage {
  title: string;
  text: string;
  image: string;
}

/**
 * Instagram hides posts behind a login, but its public embed page shows the
 * full caption and picture. Other links are read as they are.
 */
export function toReadableUrl(link: string): string {
  const post = link.match(
    /^https?:\/\/(?:www\.|m\.)?instagram\.com\/(?!share\/)(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]+)/i
  );
  if (!post) return link;
  const kind = post[1].toLowerCase() === 'reels' ? 'reel' : post[1].toLowerCase();
  return `https://www.instagram.com/${kind}/${post[2]}/embed/captioned/`;
}

/**
 * Runs inside the page. It waits for the caption and picture, because these
 * sites draw them after loading, then posts one LinkPage message.
 */
export const READ_PAGE_SCRIPT = `(function () {
  if (window.__duaReader) return;
  window.__duaReader = true;
  var tries = 0;
  function meta(name) {
    var el = document.querySelector('meta[property="' + name + '"],meta[name="' + name + '"]');
    return el ? el.content || '' : '';
  }
  function read() {
    var caption = document.querySelector('.Caption');
    var picture = document.querySelector('.EmbeddedMediaImage');
    if (caption || picture) {
      var text = '';
      if (caption) {
        var user = caption.querySelector('.CaptionUsername');
        var comments = caption.querySelector('.CaptionComments');
        text = caption.innerText;
        if (user && text.indexOf(user.innerText) === 0) text = text.slice(user.innerText.length);
        if (comments) text = text.replace(comments.innerText, '');
      }
      return { title: '', text: text, image: picture ? picture.src : '' };
    }
    return { title: meta('og:title'), text: meta('og:description'), image: meta('og:image') };
  }
  function check() {
    var page = read();
    tries += 1;
    if ((page.text && page.image) || tries >= 16) {
      window.ReactNativeWebView.postMessage(JSON.stringify(page));
    } else {
      setTimeout(check, 500);
    }
  }
  check();
})();
true;`;

export function parsePageMessage(message: string): LinkPage | null {
  try {
    const page = JSON.parse(message);
    if (!page || typeof page !== 'object') return null;
    const field = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
    const image = field(page.image);
    return {
      title: field(page.title).replace(HASHTAG, '').trim(),
      text: field(page.text),
      image: /^https:\/\//i.test(image) ? image : '',
    };
  } catch {
    return null;
  }
}

const ARABIC = /[\u0600-\u06FF]/;
// Letters that Urdu uses and Arabic does not.
const URDU = /[ٹڈڑںےھگچپ]/;

/**
 * Splits a caption into the dua and the rest: lines with Arabic script are the
 * dua, Urdu lines are its Urdu version, everything else becomes notes. A caption without
 * Arabic is kept whole: as the dua for a post, or as notes when the page has its own
 * title (YouTube), because it is then a description of the video.
 */
export function splitCaption(caption: string, title: string): {
  text: string;
  urdu: string;
  notes: string;
} {
  const lines = caption
    .replace(HASHTAG, '')
    .split('\n')
    .map((line) => line.trim())
    // Drop separators such as "." or "---" that are used to space captions out.
    .filter((line) => /[\p{L}\p{N}]/u.test(line));
  const arabic = lines.filter((line) => ARABIC.test(line));
  if (arabic.length === 0) {
    const whole = lines.join('\n');
    return title ? { text: '', urdu: '', notes: whole } : { text: whole, urdu: '', notes: '' };
  }
  return {
    text: arabic.filter((line) => !URDU.test(line)).join('\n'),
    urdu: arabic.filter((line) => URDU.test(line)).join('\n'),
    notes: lines.filter((line) => !ARABIC.test(line)).join('\n'),
  };
}
