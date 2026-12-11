/**
 * Runs work that continues after the visitor has been answered, such as
 * sending the enquiry email.
 *
 * On Vercel a function is paused once its response is sent, so the
 * platform has to be told to keep it alive until the work finishes.
 * Anywhere else the promise simply runs.
 */
function runInBackground(promise) {
  const guarded = Promise.resolve(promise).catch((err) => console.error('[background] ' + err.message));
  if (process.env.VERCEL) {
    try {
      require('@vercel/functions').waitUntil(guarded);
    } catch (err) {
      console.error('[background] waitUntil is unavailable: ' + err.message);
    }
  }
  return guarded;
}

module.exports = { runInBackground };
