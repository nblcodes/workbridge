import Link from "next/link";
import { oauthAction, signInAction } from "@/app/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { isDemoMode } from "@/lib/config";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthShell>
      <h2>로그인</h2>
      {params.error ? <p className="wb-auth-error">{params.error}</p> : null}
      {isDemoMode() ? (
        <p className="wb-auth-demo">
          데모 계정: client@demo.workbridge.kr / freelancer@demo.workbridge.kr
          <br />
          비밀번호: demo1234
        </p>
      ) : null}
      <form action={signInAction}>
        <input type="hidden" name="next" value={params.next ?? "/"} />
        <input name="email" type="email" required placeholder="아이디 또는 이메일" />
        <input name="password" type="password" required placeholder="비밀번호" />
        <div className="wb-auth-row">
          <label>
            <input type="checkbox" name="remember" defaultChecked /> 로그인 상태 유지
          </label>
          <span>비밀번호 찾기</span>
        </div>
        <button className="wb-auth-submit" type="submit">
          로그인
        </button>
      </form>
      <div className="wb-auth-or">또는</div>
      <form action={oauthAction.bind(null, "google")}>
        <button className="wb-auth-oauth" type="submit">
          구글로 로그인
        </button>
      </form>
      <form action={oauthAction.bind(null, "kakao")}>
        <button className="wb-auth-oauth" type="submit">
          카카오로 로그인
        </button>
      </form>
      <p className="wb-auth-switch">
        아직 회원이 아니신가요? <Link href="/signup">회원가입</Link>
      </p>
    </AuthShell>
  );
}
