import Link from "next/link";

export default async function PaymentFailPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; message?: string }>;
}) {
  const params = await searchParams;
  return (
    <main className="page">
      <div className="container panel">
        <h1 className="page-title">결제에 실패했습니다</h1>
        <p>{params.message || "다시 시도하거나 계약 화면으로 돌아가 주세요."}</p>
        {params.code ? <p className="muted">오류 코드 {params.code}</p> : null}
        <Link className="btn-sm" href="/contracts">
          계약 목록
        </Link>
      </div>
    </main>
  );
}
