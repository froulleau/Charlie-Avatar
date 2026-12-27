// Shared by the worker and audio.html, where runtime.getManifest may be absent.
// The multisite tests enforce parity with manifest.host_permissions.
(() => {
  const sites = ['https://chatgpt.com/*', 'https://ia.tibco.fr/*'];
  globalThis.charlieSite = url => typeof url === 'string'
    ? sites.find(pattern => url.startsWith(pattern.slice(0, -1))) || null
    : null;
})();
