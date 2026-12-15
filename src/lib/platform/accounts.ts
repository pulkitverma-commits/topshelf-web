import type { Pool, PoolClient } from "pg";
import { db, transaction } from "./db";
import { ApiError, invalid, matching, PAYLOAD_TYPE, postgresCode, SLUG, USERNAME } from "./http";
import { findUser, publicUser, type Principal, type User } from "./identity";

type Database = Pool | PoolClient;
export type Role = "owner" | "admin" | "member";
type Visibility = "private" | "members-only" | "public";

type Community = {
  id: string;
  slug: string;
  name: string;
  visibility: Visibility;
  owner_username: string;
  created_at: Date;
  role: Role | null;
};

export function username(value: unknown) {
  return matching(typeof value === "string" ? value.trim().toLowerCase() : value, USERNAME);
}

export async function getMe(principal: Principal) {
  const user = await findUser(principal);
  if (!user) return { username: null, communities: [] };
  const { rows } = await db().query(
    "SELECT c.slug, c.name, c.visibility, m.role, m.joined_at " +
      "FROM topshelf_platform.memberships m JOIN topshelf_platform.communities c ON c.id = m.community_id " +
      "WHERE m.user_id = $1 ORDER BY c.slug",
    [user.id],
  );
  return { ...publicUser(user), communities: rows };
}

export async function checkUsername(principal: Principal, input: unknown) {
  const name = username(input);
  const { rows } = await db().query<{ owned: boolean }>(
    "SELECT (u.identity_issuer = $2 AND u.identity_subject = $3) AS owned " +
      "FROM topshelf_platform.username_claims n JOIN topshelf_platform.users u ON u.id = n.user_id " +
      "WHERE n.username = $1",
    [name, principal.issuer, principal.subject],
  );
  return { username: name, available: !rows.length || rows[0].owned };
}

export async function putUsername(principal: Principal, body: Record<string, unknown>, liveAvatar?: Buffer) {
  const name = username(body.username);
  let displayName: string | null = null;
  if (body.display_name !== undefined) {
    if (typeof body.display_name !== "string") return invalid();
    displayName = body.display_name.trim();
    if (!displayName || displayName.length > 100) return invalid();
  }
  let avatar: string | null = null;
  if (body.avatar_url !== undefined && body.avatar_url !== null) {
    if (typeof body.avatar_url !== "string" || body.avatar_url.length > 2048) return invalid();
    let url: URL;
    try { url = new URL(body.avatar_url); } catch { return invalid(); }
    if (url.protocol !== "https:" || url.username || url.password) return invalid();
    avatar = url.toString();
  }

  try {
    return await transaction(async (client) => {
      const { rows } = await client.query<User>(
        "INSERT INTO topshelf_platform.users (identity_issuer, identity_subject, username, display_name, avatar_url) " +
        "VALUES ($1, $2, $3, COALESCE($4, $3), $5) " +
        "ON CONFLICT (identity_issuer, identity_subject) DO UPDATE SET " +
        "username = EXCLUDED.username, display_name = COALESCE($4, users.display_name), " +
        "avatar_url = CASE WHEN $6 THEN EXCLUDED.avatar_url ELSE users.avatar_url END " +
        "RETURNING id, username, display_name, avatar_url, created_at",
        [principal.issuer, principal.subject, name, displayName, avatar, body.avatar_url !== undefined],
      );
      const user = rows[0];
      await client.query(
        "INSERT INTO topshelf_platform.username_claims (username, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [name, user.id],
      );
      const claim = await client.query<{ user_id: string }>(
        "SELECT user_id FROM topshelf_platform.username_claims WHERE username = $1", [name],
      );
      if (claim.rows[0].user_id !== user.id) throw new ApiError(409, "username_unavailable");
      if (liveAvatar) {
        await client.query("UPDATE topshelf_platform.users SET live_avatar_jpeg = $1 WHERE id = $2",
          [liveAvatar, user.id]);
      }
      return publicUser(user);
    });
  } catch (error) {
    if (postgresCode(error) === "23505") throw new ApiError(409, "username_unavailable");
    throw error;
  }
}

export async function createCommunity(user: User, principal: Principal, body: Record<string, unknown>) {
  const slug = matching(body.slug, SLUG);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const visibility = body.visibility ?? "private";
  if (!name || name.length > 100 || !["private", "members-only", "public"].includes(String(visibility)) ||
      typeof visibility !== "string") return invalid();

  try {
    return await transaction(async (client) => {
      const { rows } = await client.query<{ id: string; created_at: Date }>(
        "INSERT INTO topshelf_platform.communities (slug, name, owner_user_id, visibility) " +
        "VALUES ($1, $2, $3, $4) RETURNING id, created_at",
        [slug, name, user.id, visibility],
      );
      const community = rows[0];
      await client.query(
        "INSERT INTO topshelf_platform.memberships (community_id, user_id, role) VALUES ($1, $2, 'owner')",
        [community.id, user.id],
      );
      await client.query(
        "INSERT INTO topshelf_platform.app_grants (community_id, app_id, can_send, can_receive) " +
        "VALUES ($1, $2, true, true)", [community.id, principal.app],
      );
      return { slug, name, visibility, owner_username: user.username, created_at: community.created_at, role: "owner" };
    });
  } catch (error) {
    if (postgresCode(error) === "23505") throw new ApiError(409, "slug_unavailable");
    throw error;
  }
}

export async function getCommunity(user: User, slug: string) {
  const { rows } = await db().query<Community>(
    "SELECT c.id, c.slug, c.name, c.visibility, u.username AS owner_username, c.created_at, m.role " +
      "FROM topshelf_platform.communities c JOIN topshelf_platform.users u ON u.id = c.owner_user_id " +
      "LEFT JOIN topshelf_platform.memberships m ON m.community_id = c.id AND m.user_id = $2 " +
      "WHERE c.slug = $1 AND (c.visibility <> 'private' OR m.user_id IS NOT NULL)",
    [slug, user.id],
  );
  if (!rows[0]) throw new ApiError(404, "community_not_found");
  const { id: _privateId, ...community } = rows[0];
  return community;
}

export async function requireMembership(client: Database, user: User, slug: string, lock = false) {
  const { rows } = await client.query<{ community_id: string; role: Role; joined_at: Date }>(
    "SELECT c.id AS community_id, m.role, m.joined_at " +
      "FROM topshelf_platform.communities c JOIN topshelf_platform.memberships m ON m.community_id = c.id " +
      "WHERE c.slug = $1 AND m.user_id = $2" + (lock ? " FOR SHARE OF m" : ""),
    [slug, user.id],
  );
  if (!rows[0]) throw new ApiError(404, "community_not_found");
  return rows[0];
}

export async function requireManager(client: PoolClient, user: User, slug: string) {
  const membership = await requireMembership(client, user, slug, true);
  if (membership.role === "member") throw new ApiError(403, "admin_required");
  return membership;
}

export async function joinCommunity(user: User, slug: string) {
  return transaction(async (client) => {
    const { rows } = await client.query<{ id: string; visibility: Visibility }>(
      "SELECT id, visibility FROM topshelf_platform.communities WHERE slug = $1 FOR UPDATE",
      [slug],
    );
    const community = rows[0];
    if (!community) throw new ApiError(404, "community_not_found");
    const present = await client.query<{ role: Role }>(
      "SELECT role FROM topshelf_platform.memberships WHERE community_id = $1 AND user_id = $2",
      [community.id, user.id],
    );
    if (present.rows[0]) return { slug, role: present.rows[0].role };
    const invitation = await client.query<{ role: "admin" | "member" }>(
      "DELETE FROM topshelf_platform.invitations WHERE community_id = $1 AND user_id = $2 " +
        "AND expires_at > clock_timestamp() RETURNING role",
      [community.id, user.id],
    );
    if (!invitation.rows[0] && community.visibility !== "public") {
      throw community.visibility === "private"
        ? new ApiError(404, "community_not_found")
        : new ApiError(403, "invitation_required");
    }

    const role = invitation.rows[0]?.role ?? "member";
    await client.query(
      "INSERT INTO topshelf_platform.memberships (community_id, user_id, role) VALUES ($1, $2, $3)",
      [community.id, user.id, role],
    );
    return { slug, role };
  });
}

export async function getMembers(user: User, slug: string, after: string, limit: number) {
  const { rows } = await db().query<{ username: string; role: Role; display_name: string; avatar_url: string | null; joined_at: Date }>(
    "SELECT members.username, members.display_name, members.avatar_url, members.role, members.joined_at " +
    "FROM topshelf_platform.communities c " +
    "JOIN topshelf_platform.memberships viewer ON viewer.community_id = c.id AND viewer.user_id = $2 " +
    "LEFT JOIN LATERAL (SELECT u.username, u.display_name, u.avatar_url, m.role, m.joined_at " +
    "FROM topshelf_platform.memberships m JOIN topshelf_platform.users u ON u.id = m.user_id " +
    "WHERE m.community_id = c.id AND u.username > $3 ORDER BY u.username LIMIT $4) members ON true " +
    "WHERE c.slug = $1 ORDER BY members.username",
    [slug, user.id, after, limit + 1],
  );
  if (!rows.length) throw new ApiError(404, "community_not_found");
  const members = rows.filter((row) => row.username !== null).slice(0, limit);
  return { members, next: rows.length > limit ? members.at(-1)?.username : null };
}

export async function inviteMember(user: User, slug: string, body: Record<string, unknown>) {
  const name = username(body.username);
  const role = body.role ?? "member";
  if (role !== "member" && role !== "admin") return invalid();

  await transaction(async (client) => {
    const manager = await requireManager(client, user, slug);
    if (role === "admin" && manager.role !== "owner") throw new ApiError(403, "owner_required");
    const target = await client.query<{ id: string }>(
      "SELECT id FROM topshelf_platform.users WHERE username = $1", [name],
    );
    if (!target.rows[0]) throw new ApiError(404, "user_not_found");
    await client.query(
      "INSERT INTO topshelf_platform.invitations (community_id, user_id, invited_by, role, expires_at) " +
        "VALUES ($1, $2, $3, $4, clock_timestamp() + interval '7 days') " +
        "ON CONFLICT (community_id, user_id) DO UPDATE SET invited_by = EXCLUDED.invited_by, " +
        "role = EXCLUDED.role, expires_at = EXCLUDED.expires_at",
      [manager.community_id, target.rows[0].id, user.id, role],
    );
  });
}

export async function removeMember(user: User, slug: string, name: string) {
  await transaction(async (client) => {
    const manager = await requireManager(client, user, slug);
    const { rows } = await client.query<{ user_id: string; role: Role }>(
      "SELECT m.user_id, m.role FROM topshelf_platform.memberships m JOIN topshelf_platform.users u ON u.id = m.user_id " +
      "WHERE m.community_id = $1 AND u.username = $2",
      [manager.community_id, name],
    );
    const member = rows[0];
    if (!member) throw new ApiError(404, "member_not_found");
    if (member.role === "owner" || (member.role === "admin" && manager.role !== "owner")) {
      throw new ApiError(403, "member_removal_denied");
    }
    // Remove any prior invitation so the old token-free invitation cannot restore membership.
    await client.query("DELETE FROM topshelf_platform.invitations WHERE community_id = $1 AND user_id = $2",
      [manager.community_id, member.user_id]);
    await client.query(
      "DELETE FROM topshelf_platform.memberships WHERE community_id = $1 AND user_id = $2",
      [manager.community_id, member.user_id],
    );
  });
}

function payloadTypes(input: unknown) {
  if (input === null || input === undefined) return null;
  if (!Array.isArray(input) || input.length > 100) return invalid();
  return [...new Set(input.map((value) => matching(value, PAYLOAD_TYPE)))];
}

export async function putAppGrant(user: User, slug: string, app: string, body: Record<string, unknown>) {
  if (typeof body.can_send !== "boolean" || typeof body.can_receive !== "boolean") return invalid();
  const sendTypes = payloadTypes(body.send_types);
  const receiveTypes = payloadTypes(body.receive_types);
  await transaction(async (client) => {
    const manager = await requireManager(client, user, slug);
    const result = await client.query(
      "INSERT INTO topshelf_platform.app_grants (community_id, app_id, can_send, can_receive, send_types, receive_types) " +
      "SELECT $1, id, $3, $4, $5, $6 FROM topshelf_platform.apps WHERE id = $2 AND active " +
      "ON CONFLICT (community_id, app_id) DO UPDATE SET can_send = EXCLUDED.can_send, " +
      "can_receive = EXCLUDED.can_receive, send_types = EXCLUDED.send_types, receive_types = EXCLUDED.receive_types",
      [manager.community_id, app, body.can_send, body.can_receive, sendTypes, receiveTypes],
    );
    if (!result.rowCount) throw new ApiError(404, "app_not_found");
  });
  return { app, can_send: body.can_send, can_receive: body.can_receive, send_types: sendTypes, receive_types: receiveTypes };
}

export async function removeAppGrant(user: User, slug: string, app: string) {
  await transaction(async (client) => {
    const manager = await requireManager(client, user, slug);
    await client.query("DELETE FROM topshelf_platform.app_grants WHERE community_id = $1 AND app_id = $2",
      [manager.community_id, app]);
  });
}
