"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="page">
      <div className="container panel" style={{ maxWidth: 560, textAlign: "center" }}>
        <h1 className="page-title">문제가 발생했습니다</h1>
        <p className="page-sub">잠시 후 다시 시도해 주세요. 같은 문제가 계속되면 고객센터로 알려 주세요.</p>
        <div className="row-actions" style={{ justifyContent: "center" }}>
          <button className="btn-sm" type="button" onClick={() => retry()}>
            다시 시도
          </button>
          <Link className="btn-line" href="/">
            홈으로 이동
          </Link>
        </div>
      </div>
    </main>
  );
}