export default function PaymentFailPage() {
  return (
    <main className="page">
      <div className="container panel">
        <h1 className="page-title">결제에 실패했습니다</h1>
        <p>다시 시도하거나 계약 화면으로 돌아가 주세요.</p>
        <a href="/contracts">계약 목록</a>
      </div>
    </main>
  );
}
