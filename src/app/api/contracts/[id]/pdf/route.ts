import { ensureContractDocument, readContractPdf } from "@/lib/contracts/document";
import { getSessionUser } from "@/lib/session";

export const maxDuration = 120;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const { id } = await params;
  try {
    const document = await ensureContractDocument(user.id, id);
    if (!document) return Response.json({ error: "양측 서명이 끝난 계약서만 내려받을 수 있습니다." }, { status: 404 });
    const pdf = await readContractPdf(id);
    if (!pdf) return Response.json({ error: "계약서 파일을 찾을 수 없습니다." }, { status: 404 });
    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="workbridge-contract-${id}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "계약서를 내려받지 못했습니다.";
    const status = message.includes("찾을 수 없습니다") ? 404 : 500;
    return Response.json({ error: message }, { status });
  }
}
