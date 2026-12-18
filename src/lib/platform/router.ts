import {
  checkUsername, createCommunity, getCommunity, getMe, getMembers, inviteMember, joinCommunity,
  putAppGrant, putUsername, removeAppGrant, removeMember,
} from "./accounts";
import { ApiError, empty, invalid, json, limitParam, MAX_TRANSFER_BYTES, objectBody, postgresCode, sinceParam, USERNAME } from "./http";
import { authenticate, requireUser, type Principal } from "./identity";
import { acknowledgeLive, createLiveProfile, deliver, leave, legacyInbox, liveSearch, liveSession, liveState, renew, UUID } from "./live";
import { approvedOrigin, requireAppOrigin, withOrigin } from "./origins";
import { exchangeCommunityToken, requireCommunitySignInReady } from "./google-community";
import { acknowledge, listTransfers, sendTransfer } from "./transfers";
import { dispatchWebhooks, setWebhook } from "./webhooks";
import { chatAttachment, chatDirectory, chatList, chatMessages, maxChatBody, readChat, requireChatPresence,
  sendChatMessage, updateChat } from "./community-chat";

type Route = {
  method: "GET" | "PUT" | "POST" | "DELETE";
  path: RegExp;
  run: (request: Request, principal: Principal, params: string[]) => Promise<Response>;
};

const SLUG = "([a-z0-9][a-z0-9-]{0,62})";
const APP = "([a-z0-9][a-z0-9._-]{0,63})";
const USER = "([a-z0-9_]{1,32})";
const COMMUNITY = "communities/" + SLUG;
const match = (pattern: string) => new RegExp("^" + pattern + "$");

async function chatUser(request: Request, actor: Principal) {
  const session = liveSession(request, actor);
  const user = await requireUser(actor);
  await requireChatPresence(user, actor, session);
  return user;
}

const routes: Route[] = [
  { method: "GET", path: match("live/chat/state"), run: async (req, actor) => {
    const search = liveSearch(req);
    const peer = new URL(req.url).searchParams.get("peer");
    if (peer !== null && !USERNAME.test(peer)) return invalid();
    const user = await chatUser(req, actor);
    const [people, chats, incoming, selected] = await Promise.all([
      chatDirectory(user, actor, search), chatList(user, actor, peer ?? undefined), legacyInbox(user, actor, liveSession(req, actor)),
      peer ? chatDirectory(user, actor, { term: peer, mode: "username" }) : [],
    ]);
    return json({ people, chats, incoming, selectedPerson: selected.find((person) => person.username === peer) ?? null,
      emailMatch: search.mode === "email" && people.length > 0 });
  } },
  { method: "GET", path: match("live/chat/messages/" + USER), run: async (req, actor, [peer]) =>
    json(await chatMessages(await chatUser(req, actor), actor, peer, new URL(req.url).searchParams.get("before"))) },
  { method: "POST", path: match("live/chat/messages"), run: async (req, actor) => {
    await sendChatMessage(await chatUser(req, actor), actor, await objectBody(req, maxChatBody));
    return empty();
  } },
  { method: "GET", path: match("live/chat/attachment/(" + UUID + ")"), run: async (req, actor, [id]) =>
    json(await chatAttachment(await chatUser(req, actor), actor, id)) },
  { method: "POST", path: match("live/chat/read/(" + UUID + ")"), run: async (req, actor, [id]) => {
    await readChat(await chatUser(req, actor), actor, id);
    return empty();
  } },
  { method: "PUT", path: match("live/chat/people/" + USER), run: async (req, actor, [peer]) => {
    await updateChat(await chatUser(req, actor), actor, peer, await objectBody(req, 512));
    return empty();
  } },
  { method: "PUT", path: match("live/profile"), run: async (req, actor) => {
    liveSession(req, actor);
    return json(await createLiveProfile(actor, await objectBody(req, 18_000)));
  } },
  { method: "POST", path: match("live/presence"), run: async (req, actor) => {
    await renew(await requireUser(actor), actor, liveSession(req, actor), true, req.headers.get("x-topshelf-email-discovery") === "1");
    return empty();
  } },
  { method: "PUT", path: match("live/presence"), run: async (req, actor) => {
    await renew(await requireUser(actor), actor, liveSession(req, actor), false, req.headers.get("x-topshelf-email-discovery") === "1");
    return empty();
  } },
  { method: "DELETE", path: match("live/presence"), run: async (req, actor) => {
    await leave(await requireUser(actor), actor, liveSession(req, actor));
    return empty();
  } },
  { method: "GET", path: match("live/state"), run: async (req, actor) => {
    return json(await liveState(await requireUser(actor), actor, liveSession(req, actor), liveSearch(req)));
  } },
  { method: "POST", path: match("live/deliveries"), run: async (req, actor) => {
    await deliver(await requireUser(actor), actor, liveSession(req, actor), await objectBody(req, MAX_TRANSFER_BYTES));
    return empty();
  } },
  { method: "POST", path: match("live/deliveries/(" + UUID + ")/ack"), run: async (req, actor, [id]) => {
    await acknowledgeLive(await requireUser(actor), actor, liveSession(req, actor), id);
    return empty();
  } },
  { method: "GET", path: match("me"), run: async (_, actor) => json(await getMe(actor)) },
  { method: "POST", path: match("users/check-username"), run: async (req, actor) =>
    json(await checkUsername(actor, (await objectBody(req)).username)) },
  { method: "PUT", path: match("me/username"), run: async (req, actor) =>
    json(await putUsername(actor, await objectBody(req))) },
  { method: "POST", path: match("communities"), run: async (req, actor) =>
    json(await createCommunity(await requireUser(actor), actor, await objectBody(req)), 201) },
  { method: "GET", path: match(COMMUNITY), run: async (_, actor, [slug]) =>
    json(await getCommunity(await requireUser(actor), slug)) },
  { method: "POST", path: match(COMMUNITY + "/join"), run: async (_, actor, [slug]) =>
    json(await joinCommunity(await requireUser(actor), slug)) },
  { method: "GET", path: match(COMMUNITY + "/members"), run: async (req, actor, [slug]) => {
    const params = new URL(req.url).searchParams;
    const after = params.get("after") ?? "";
    if (after && !USERNAME.test(after)) return invalid();
    return json(await getMembers(await requireUser(actor), slug, after, limitParam(params.get("limit"), 50, 100)));
  } },
  { method: "POST", path: match(COMMUNITY + "/invites"), run: async (req, actor, [slug]) => {
    await inviteMember(await requireUser(actor), slug, await objectBody(req));
    return empty();
  } },
  { method: "DELETE", path: match(COMMUNITY + "/members/" + USER), run: async (_, actor, [slug, username]) => {
    await removeMember(await requireUser(actor), slug, username);
    return empty();
  } },
  { method: "PUT", path: match(COMMUNITY + "/apps/" + APP), run: async (req, actor, [slug, app]) =>
    json(await putAppGrant(await requireUser(actor), slug, app, await objectBody(req))) },
  { method: "DELETE", path: match(COMMUNITY + "/apps/" + APP), run: async (_, actor, [slug, app]) => {
    await removeAppGrant(await requireUser(actor), slug, app);
    return empty();
  } },
  { method: "POST", path: match(COMMUNITY + "/transfer"), run: async (req, actor, [slug]) => {
    const value = await sendTransfer(await requireUser(actor), actor, slug, req.headers.get("idempotency-key"),
      await objectBody(req, MAX_TRANSFER_BYTES));
    return json(value, value.replayed ? 200 : 201);
  } },
  { method: "GET", path: match(COMMUNITY + "/transfers"), run: async (req, actor, [slug]) => {
    const params = new URL(req.url).searchParams;
    const app = params.get("app");
    if (app !== null && app !== actor.app) throw new ApiError(403, "app_mismatch");
    return json(await listTransfers(await requireUser(actor), actor, slug, sinceParam(params.get("since")),
      limitParam(params.get("limit"), 20, 25)));
  } },
  { method: "POST", path: match("transfers/([0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12})/ack"),
    run: async (_, actor, [id]) => {
      await acknowledge(await requireUser(actor), actor, id);
      return empty();
    } },
  { method: "POST", path: match(COMMUNITY + "/webhooks"), run: async (req, actor, [slug]) =>
    json(await setWebhook(await requireUser(actor), actor, slug, await objectBody(req))) },
];

export async function handlePlatformRequest(request: Request, segments: string[]) {
  let origin: string | null = null;
  try {
    if (segments.some((part) => part.includes("/"))) throw new ApiError(404, "not_found");
    const path = segments.join("/");
    if (path === "live/ready") {
      if (request.method !== "GET") throw new ApiError(405, "method_not_allowed", { Allow: "GET" });
      await requireCommunitySignInReady();
      return empty();
    }
    if (path === "auth/google/token") {
      if (request.method !== "POST") throw new ApiError(405, "method_not_allowed", { Allow: "POST" });
      return await exchangeCommunityToken(request);
    }
    if (path === "internal/webhooks/dispatch") {
      if (request.method !== "POST") throw new ApiError(405, "method_not_allowed", { Allow: "POST" });
      return json(await dispatchWebhooks(request));
    }

    const candidates = routes.filter((route) => route.path.test(path));
    if (!candidates.length) throw new ApiError(404, "not_found");
    origin = approvedOrigin(request);
    if (request.method === "OPTIONS" && origin) {
      const method = request.headers.get("access-control-request-method");
      if (!method || !candidates.some((candidate) => candidate.method === method)) throw new ApiError(405, "method_not_allowed");
      const response = empty();
      response.headers.set("Access-Control-Allow-Methods", method);
      response.headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type, Idempotency-Key, X-TopShelf-Session");
      return withOrigin(response, origin);
    }
    const route = candidates.find((candidate) => candidate.method === request.method);
    if (!route) throw new ApiError(405, "method_not_allowed", { Allow: candidates.map((item) => item.method).join(", ") });
    const actor = await authenticate(request);
    requireAppOrigin(origin, actor.app);
    return withOrigin(await route.run(request, actor, route.path.exec(path)!.slice(1)), origin);
  } catch (error) {
    if (error instanceof ApiError) {
      return withOrigin(Response.json({ error: error.code }, {
        status: error.status,
        headers: { "Cache-Control": "no-store", ...error.headers },
      }), origin);
    }
    const code = postgresCode(error);
    // Avoid printing queries, tokens, user identifiers, metadata, or payloads to the hosting logs.
    console.error("TopShelf platform request failed", code && /^[0-9A-Z]{5}$/.test(code) ? code : "internal");
    if (code === "40001" || code === "40P01" || code === "55P03" || code === "57014") {
      return withOrigin(Response.json({ error: "temporarily_unavailable" }, {
        status: 503,
        headers: { "Cache-Control": "no-store", "Retry-After": "1" },
      }), origin);
    }
    return withOrigin(json({ error: "internal_error" }, 500), origin);
  }
}
