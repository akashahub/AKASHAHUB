/**
 * Cloudflare Worker — token LiveKit da Arquitetura de Legado.
 * Required bindings: LIVEKIT_API_KEY (Secret), LIVEKIT_API_SECRET (Secret),
 * LIVEKIT_WS_URL (Variable), FIREBASE_PROJECT_ID (Variable).
 * Optional: ALLOWED_ORIGINS (comma-separated exact origins).
 */
const MENTOR_EMAILS = new Set(["yanfili.simon@gmail.com","plmacramo@gmail.com","sendatantrica@gmail.com","opatricksimon@gmail.com"]);
const ROOM_BY_ACCESS = { vip: "al-vip", essential_group: "al-essential-group" };
let jwksCache = null;
let jwksExpiresAt = 0;\nlet firebaseAdminToken = null;\nlet firebaseAdminTokenExpiresAt = 0;

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== "/al") return legacyAfFetch(req, env);
    return secureAlFetch(req, env);
  }
};

async function secureAlFetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const headers = corsHeaders(origin, env);
    if (req.method === "OPTIONS") return new Response(null, { headers });
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, headers);
    if (!env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET || !env.LIVEKIT_WS_URL || !env.FIREBASE_PROJECT_ID)
      return json({ error: "server_configuration" }, 500, headers);
    const auth = req.headers.get("Authorization") || "";
    const match = auth.match(/^Bearer\s+(.+)$/i);
    if (!match) return json({ error: "unauthorized" }, 401, headers);
    let claims;
    try { claims = await verifyFirebaseIdToken(match[1], env.FIREBASE_PROJECT_ID); }
    catch { return json({ error: "invalid_firebase_token" }, 401, headers); }
    let body = {};
    try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, headers); }
    const uid = claims.sub;
    const email = String(claims.email || "").trim().toLowerCase();
    const isMentor = claims.sub === "1GO7dRdFUFg2NwYwzOwjvtWfpAS2" || (claims.email_verified === true && MENTOR_EMAILS.has(email));
    let room;
    if (isMentor) {
      room = String(body.room || "");
      if (!Object.values(ROOM_BY_ACCESS).includes(room)) return json({ error: "choose_valid_room" }, 400, headers);
    } else {
      let access;
      try { access = await readOwnLegacyAccess(env.FIREBASE_PROJECT_ID, uid, match[1]); }
      catch { return json({ error: "access_lookup_failed" }, 503, headers); }
      room = ROOM_BY_ACCESS[String(access?.liveRoom || "")];
      if (!room) return json({ error: "room_access_not_granted" }, 403, headers);
    }
    const name = String(claims.name || email || "Participante").slice(0, 80);
    try { await provisionAlChatAccess(env, { uid, room, name, email, isMentor }); }
    catch (error) {
      console.error("[AL chat membership]", error?.message || error);
      return json({ error: "chat_access_provision_failed" }, 503, headers);
    }
    const token = await signLivekit(env, { identity: uid, room, name, isMentor });
    return json({ token, url: env.LIVEKIT_WS_URL, room }, 200, headers);
}

async function legacyAfFetch(req, env) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "content-type,authorization",
    "Access-Control-Allow-Methods": "POST,OPTIONS"
  };
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return new Response("method", { status: 405, headers });
  let body = {};
  try { body = await req.json(); } catch { body = {}; }
  const identity = String(body.identity || "").slice(0, 80);
  const room = String(body.room || "mentoria-principal").replace(/[^a-zA-Z0-9_.-]/g, "-").slice(0, 80);
  const name = String(body.name || "Participante").slice(0, 80);
  // A rota legada do AF não pode emitir tokens para as salas privadas da AL.
  if (room === "al-vip" || room === "al-essential-group") return Response.json({ error: "room_not_available_on_legacy_endpoint" }, { status: 403, headers });
  if (!identity) return Response.json({ error: "identity" }, { status: 400, headers });
  if (!env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) return Response.json({ error: "config" }, { status: 500, headers });
  const token = await signLegacyAfLivekit(env, { identity, room, name, mentor: !!body.mentor });
  return Response.json({ token, url: env.LIVEKIT_WS_URL || "" }, { headers });
}
async function signLegacyAfLivekit(env, { identity, room, name, mentor }) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: env.LIVEKIT_API_KEY, sub: identity, name, nbf: now - 10, exp: now + 60 * 60 * 6,
    jti: identity + "-" + now,
    video: { roomJoin: true, room, canPublish: true, canSubscribe: true, canPublishData: true, roomAdmin: !!mentor }
  }));
  const data = header + "." + payload;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.LIVEKIT_API_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return data + "." + b64url(sig);
}

function corsHeaders(origin, env) {
  const allowed = String(env.ALLOWED_ORIGINS || "https://akashahub.com.br,https://www.akashahub.com.br").split(",").map(s => s.trim()).filter(Boolean);
  return {
    "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : "https://akashahub.com.br",
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "content-type,authorization",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Access-Control-Max-Age": "86400"
  };
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
}
function decodeB64Url(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}
function decodeJsonPart(part) { return JSON.parse(new TextDecoder().decode(decodeB64Url(part))); }
async function getFirebaseJwks() {
  if (jwksCache && Date.now() < jwksExpiresAt) return jwksCache;
  const response = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  if (!response.ok) throw new Error("jwks_unavailable");
  jwksCache = await response.json(); jwksExpiresAt = Date.now() + 3600000; return jwksCache;
}
async function verifyFirebaseIdToken(token, projectId) {
  const parts = String(token).split(".");
  if (parts.length !== 3) throw new Error("malformed_token");
  const header = decodeJsonPart(parts[0]), claims = decodeJsonPart(parts[1]);
  if (header.alg !== "RS256" || !header.kid) throw new Error("bad_header");
  const jwks = await getFirebaseJwks();
  const jwk = (jwks.keys || []).find(k => k.kid === header.kid && k.alg === "RS256");
  if (!jwk) throw new Error("unknown_signing_key");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decodeB64Url(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  const now = Math.floor(Date.now() / 1000);
  if (!valid || claims.aud !== projectId || claims.iss !== "https://securetoken.google.com/" + projectId ||
      !claims.sub || claims.sub.length > 128 || !Number.isFinite(claims.exp) || claims.exp <= now ||
      !Number.isFinite(claims.iat) || claims.iat > now + 60 || claims.exp - claims.iat > 3660)
    throw new Error("invalid_claims");
  return claims;
}
async function readOwnLegacyAccess(projectId, uid, idToken) {
  const url = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(projectId) +
    "/databases/(default)/documents/legacyAccess/" + encodeURIComponent(uid);
  const response = await fetch(url, { headers: { Authorization: "Bearer " + idToken } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("access_lookup_failed");
  const doc = await response.json();
  return { liveRoom: doc.fields?.liveRoom?.stringValue || "" };
}

/**
 * Sincroniza permissões de chat usando credencial administrativa do Firebase.
 * Secrets do Worker: FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY.
 * Variable: FIREBASE_DATABASE_URL.
 * O cliente nunca pode gravar em members nem criar a lista privada do mentor.
 */
async function provisionAlChatAccess(env, { uid, room, name, email, isMentor }) {
  if (!env.FIREBASE_DATABASE_URL || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY)
    throw new Error("firebase_admin_credentials_missing");
  const mentorUid = "1GO7dRdFUFg2NwYwzOwjvtWfpAS2";
  const writes = [
    ["alLiveRooms/" + room + "/members/" + uid, true]
  ];
  if (!isMentor) {
    writes.push(
      ["privateChats/mentor_" + uid + "/members/" + uid, true],
      ["privateChats/mentor_" + uid + "/members/" + mentorUid, true],
      ["privateChatsByMentor/" + mentorUid + "/" + uid, {
        name: String(name || email || "Mentorando").slice(0, 80),
        email: String(email || "").slice(0, 160),
        updatedAt: Date.now()
      }]
    );
  }
  const token = await getFirebaseAdminToken(env);
  await Promise.all(writes.map(([path, value]) => firebaseAdminPut(env, token, path, value)));
}
async function getFirebaseAdminToken(env) {
  if (firebaseAdminToken && Date.now() < firebaseAdminTokenExpiresAt - 60000) return firebaseAdminToken;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: env.FIREBASE_CLIENT_EMAIL,
    sub: env.FIREBASE_CLIENT_EMAIL,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
    scope: "https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email"
  }));
  const unsigned = header + "." + payload;
  const pem = String(env.FIREBASE_PRIVATE_KEY).replace(/\\n/g, "\n");
  const keyData = decodePem(pem);
  const key = await crypto.subtle.importKey("pkcs8", keyData, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const assertion = unsigned + "." + b64url(signature);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion })
  });
  if (!response.ok) throw new Error("firebase_admin_oauth_failed_" + response.status);
  const data = await response.json();
  firebaseAdminToken = data.access_token;
  firebaseAdminTokenExpiresAt = Date.now() + Number(data.expires_in || 3600) * 1000;
  return firebaseAdminToken;
}
function decodePem(pem) {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\s/g, "");
  const binary = atob(body);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function firebaseAdminPut(env, token, path, value) {
  const base = String(env.FIREBASE_DATABASE_URL).replace(/\/+$/, "");
  const url = base + "/" + path.split("/").map(encodeURIComponent).join("/") + ".json?access_token=" + encodeURIComponent(token);
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value)
  });
  if (!response.ok) throw new Error("firebase_rtdb_write_failed_" + response.status);
}
\nfunction b64url(value) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : new Uint8Array(value);
  let binary = ""; for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function signLivekit(env, { identity, room, name, isMentor }) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: env.LIVEKIT_API_KEY, sub: identity, name, nbf: now - 5, exp: now + 3600, jti: identity + "-" + now,
    video: { roomJoin: true, room, canPublish: true, canSubscribe: true, canPublishData: true, roomAdmin: isMentor }
  }));
  const data = header + "." + payload;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.LIVEKIT_API_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return data + "." + b64url(sig);
}
