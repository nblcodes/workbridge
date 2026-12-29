import { readContractSignature } from "@/lib/contracts/document";
import { getContract } from "@/lib/data";
import { getSessionUser } from "@/lib/session";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; role: string }> }) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const { id, role } = await params;
  if (role !== "client" && role !== "freelancer") return Response.json({ error: "잘못된 요청입니다." }, { status: 400 });
  const contract = await getContract(user.id, id);
  if (!contract) return Response.json({ error: "계약서를 찾을 수 없습니다." }, { status: 404 });
  const image = await readContractSignature(id, role);
  if (!image) return Response.json({ error: "서명 이미지를 찾을 수 없습니다." }, { status: 404 });
  return new Response(image, {
    headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" },
  });
}
