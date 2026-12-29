import { NextResponse } from "next/server";
import { unreadCount } from "@/lib/data";
import { getSessionUser } from "@/lib/session";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ count: 0 });
  return NextResponse.json({ count: await unreadCount(user.id) });
}
