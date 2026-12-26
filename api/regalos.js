import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { gifts } from "../src/data/regalos.js";

const path = "regalos.json";

function reply(status, data = null, cookie) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
  });
  if (cookie) headers.set("Set-Cookie", cookie);
  return Response.json(data, { status, headers });
}

function normalize(value) {
  return value.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

async function handle(request) {
  const { method, headers } = request;
  if (!["GET", "POST", "DELETE"].includes(method)) return reply(405);
  if (!process.env.GIFT_ANSWER?.trim()) return reply(503);

  let id;
  if (method !== "GET") {
    if (headers.get("content-type")?.split(";")[0] !== "application/json") return reply(415);
    const body = await request.json().catch(() => null);
    id = body?.id;
    if (!gifts.some(gift => gift.id === id)) return reply(400);

    if (method === "POST") {
      const answer = body.answer;
      if (typeof answer !== "string" || answer.length > 100 ||
          normalize(answer) !== normalize(process.env.GIFT_ANSWER)) return reply(403);
    }
  }

  const file = await get(path, { access: "private", useCache: false });
  if (!file) return reply(503);
  const claims = await new Response(file.stream).json();
  const cookies = headers.get("cookie")?.split(/;\s*/) ?? [];
  const owns = key => claims[key] && cookies.includes(`regalo-${key}=${claims[key]}`);

  let cookie;
  if (method !== "GET") {
    if (method === "POST") {
      if (claims[id]) return reply(409);
      claims[id] = crypto.randomUUID();
    } else {
      if (!owns(id)) return reply(403);
      delete claims[id];
    }

    // Reject a stale write even if two people confirm at the same time.
    await put(path, JSON.stringify(claims), {
      access: "private",
      contentType: "application/json",
      allowOverwrite: true,
      ifMatch: file.blob.etag,
    });
    cookie = `regalo-${id}=${claims[id] ?? ""}; Path=/api/regalos; HttpOnly; Secure; SameSite=Lax; Max-Age=${claims[id] ? 31536000 : 0}`;
  }

  const states = {};
  for (const gift of gifts) {
    const key = gift.id;
    const mine = key === id || owns(key);
    states[key] = !claims[key] ? "available" : mine ? "mine" : "taken";
  }
  return reply(200, states, cookie);
}

export default {
  async fetch(request) {
    try {
      return await handle(request);
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return reply(409);
      console.error("Gift storage unavailable", error.name);
      return reply(503);
    }
  },
};
