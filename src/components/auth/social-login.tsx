import { oauthStartPath, type OauthProvider } from "@/lib/auth/oauth";

const PROVIDERS: { id: OauthProvider; label: string; className: string }[] = [
  { id: "google", label: "구글로 로그인", className: "google" },
  { id: "kakao", label: "카카오로 로그인", className: "kakao" },
  { id: "naver", label: "네이버로 로그인", className: "naver" },
];

export function SocialLogin({ next }: { next?: string }) {
  return (
    <div className="wb-auth-oauth-list">
      {PROVIDERS.map((provider) => (
        <a
          key={provider.id}
          className={`wb-auth-oauth ${provider.className}`}
          href={oauthStartPath(provider.id, next)}
        >
          {provider.label}
        </a>
      ))}
    </div>
  );
}
