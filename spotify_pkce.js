
// PKCE helper for Spotify Authorization Code Flow with PKCE
// Requires config.js to set window.EA_CONFIG.SPOTIFY_CLIENT_ID and REDIRECT_URI

function generateRandomString(length) {
  const array = new Uint8Array(length);
  window.crypto.getRandomValues(array);
  return Array.from(array, dec => ('0' + dec.toString(16)).slice(-2)).join('');
}

function base64urlencode(str) {
  return btoa(String.fromCharCode.apply(null, new Uint8Array(str)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256(plain) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  const hash = await window.crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(hash);
}

async function createCodeChallenge(code_verifier) {
  const hashed = await sha256(code_verifier);
  return base64urlencode(hashed);
}

window.SpotifyPKCE = {
  async initAuth() {
    const client_id = window.EA_CONFIG.SPOTIFY_CLIENT_ID;
    const redirect_uri = window.EA_CONFIG.REDIRECT_URI;
    if(!client_id || client_id.includes('TU_CLIENT_ID')) {
      alert('Por favor configura config.js con tu SPOTIFY_CLIENT_ID y REDIRECT_URI');
      return;
    }
    const state = generateRandomString(16);
    const code_verifier = generateRandomString(64);
    const code_challenge = await createCodeChallenge(code_verifier);
    sessionStorage.setItem('ea_spotify_verifier', code_verifier);
    const scope = [
      'user-read-playback-state',
      'user-modify-playback-state',
      'user-read-currently-playing',
      'user-read-email',
      'user-read-private'
    ].join(' ');
    const authURL = 'https://accounts.spotify.com/authorize' +
      '?response_type=code' +
      '&client_id=' + encodeURIComponent(client_id) +
      '&scope=' + encodeURIComponent(scope) +
      '&redirect_uri=' + encodeURIComponent(redirect_uri) +
      '&state=' + encodeURIComponent(state) +
      '&code_challenge_method=S256' +
      '&code_challenge=' + encodeURIComponent(code_challenge);
    window.location = authURL;
  },

  async handleRedirect() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if(!code) return null;
    const code_verifier = sessionStorage.getItem('ea_spotify_verifier');
    const client_id = window.EA_CONFIG.SPOTIFY_CLIENT_ID;
    const redirect_uri = window.EA_CONFIG.REDIRECT_URI;

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code: code,
      redirect_uri: redirect_uri,
      client_id: client_id,
      code_verifier: code_verifier
    });

    try {
      const resp = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: {'Content-Type':'application/x-www-form-urlencoded'}, body });
      const data = await resp.json();
      if(data.access_token) {
        const now = Date.now();
        const payload = {
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          expires_at: now + (data.expires_in * 1000)
        };
        localStorage.setItem('ea_spotify_tokens', JSON.stringify(payload));
        window.history.replaceState({}, document.title, window.location.pathname);
        return payload;
      } else {
        console.error('Token exchange failed', data);
        return null;
      }
    } catch(err) {
      console.error('Token exchange error', err);
      return null;
    }
  },

  async refreshTokenIfNeeded() {
    const stored = JSON.parse(localStorage.getItem('ea_spotify_tokens') || 'null');
    if(!stored || !stored.refresh_token) return null;
    if(Date.now() < stored.expires_at - 60000) return stored;
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: stored.refresh_token,
      client_id: window.EA_CONFIG.SPOTIFY_CLIENT_ID
    });
    try {
      const resp = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: {'Content-Type':'application/x-www-form-urlencoded'}, body });
      const data = await resp.json();
      if(data.access_token) {
        stored.access_token = data.access_token;
        stored.expires_at = Date.now() + (data.expires_in * 1000);
        localStorage.setItem('ea_spotify_tokens', JSON.stringify(stored));
        return stored;
      } else {
        console.error('Refresh failed', data);
        return null;
      }
    } catch(err) {
      console.error('Refresh error', err);
      return null;
    }
  },

  async getAccessToken() {
    await this.refreshTokenIfNeeded();
    const stored = JSON.parse(localStorage.getItem('ea_spotify_tokens') || 'null');
    return stored ? stored.access_token : null;
  },

  logout() {
    localStorage.removeItem('ea_spotify_tokens');
    sessionStorage.removeItem('ea_spotify_verifier');
    alert('Sesión Spotify cerrada en esta app.');
  }
};
