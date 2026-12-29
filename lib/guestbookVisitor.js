const VISITOR_COOKIE = "mt_guestbook";
const VISITOR_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function readVisitor(request) {
  const existing = request.cookies.get(VISITOR_COOKIE)?.value;
  if (existing && VISITOR_ID.test(existing)) {
    return { visitorId: existing, isNew: false };
  }
  return { visitorId: crypto.randomUUID(), isNew: true };
}

export function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "";
  return ip;
}

export function withVisitorCookie(response, visitor) {
  if (visitor.isNew) {
    response.cookies.set(VISITOR_COOKIE, visitor.visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}
