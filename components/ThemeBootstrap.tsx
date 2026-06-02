// Inline <script> that runs before React hydrates and applies the persisted
// theme, preventing a flash when the user has the opposite mode stored.
export function ThemeBootstrap() {
  const code = `(function () {
    try {
      var t = localStorage.getItem('po-theme');
      if (t === 'light' || t === 'dark') {
        document.documentElement.setAttribute('data-theme', t);
      }
    } catch (e) {}
  })();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
