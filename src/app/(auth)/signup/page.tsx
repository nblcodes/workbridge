import Link from "next/link";
import { signUpAction } from "@/app/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { SocialLogin } from "@/components/auth/social-login";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return (
    <AuthShell>
      <h2>회원가입</h2>
      {params.error ? <p className="wb-auth-error">{params.error}</p> : null}
      <form action={signUpAction}>
        <input name="name" required placeholder="이름" />
        <input name="email" type="email" required placeholder="아이디 또는 이메일" />
        <input name="password" type="password" minLength={6} required placeholder="비밀번호" />
        <button className="wb-auth-submit" type="submit">
          가입하기
        </button>
      </form>
      <div className="wb-auth-or">또는</div>
      <SocialLogin />
      <p className="wb-auth-switch">
        이미 계정이 있나요? <Link href="/login">로그인</Link>
      </p>
    </AuthShell>
  );
}
