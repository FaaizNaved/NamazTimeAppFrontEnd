const { withMainActivity } = require('expo/config-plugins');

/**
 * On Android 12+ Back can destroy the activity while the app keeps running, and a quick reopen then shows
 * a blank screen. The template already minimises on older versions; do that on all of them.
 */
module.exports = (config) =>
  withMainActivity(config, (c) => {
    const after = 'run {';
    if (c.modResults.contents.includes(after)) return c; // prebuild re-run on an already patched project
    const before = 'if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.R) {';
    if (!c.modResults.contents.includes(before)) {
      throw new Error('back-minimises: MainActivity template changed, check invokeDefaultOnBackPressed');
    }
    c.modResults.contents = c.modResults.contents.replace(before, after);
    return c;
  });
