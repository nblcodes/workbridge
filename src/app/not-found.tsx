import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <div className="container panel" style={{ maxWidth: 560, textAlign: "center" }}>
        <h1 className="page-title">페이지를 찾을 수 없습니다</h1>
        <p className="page-sub">주소가 바뀌었거나 존재하지 않는 페이지입니다.</p>
        <Link className="btn-sm" href="/">
          홈으로 이동
        </Link>
      </div>
    </main>
  );
}
