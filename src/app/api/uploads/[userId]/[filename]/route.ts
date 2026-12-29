import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string; filename: string }> },
) {
  const { userId, filename } = await params;
  if (!/^[a-zA-Z0-9-]+$/.test(userId) || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return NextResponse.json({ error: "잘못된 파일 경로입니다." }, { status: 400 });
  }
  const filePath = path.join(process.cwd(), ".data", "uploads", userId, filename);
  if (!existsSync(filePath)) return NextResponse.json({ error: "파일을 찾을 수 없습니다." }, { status: 404 });
  const ext = path.extname(filename).toLowerCase();
  return new NextResponse(readFileSync(filePath), {
    headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream" },
  });
}
