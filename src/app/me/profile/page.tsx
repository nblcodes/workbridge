import { updateProfileAction } from "@/app/actions";
import { SkillPicker } from "@/components/forms/skill-picker";
import { BUSINESS_FIELDS, FREELANCER_CATEGORIES } from "@/lib/constants";
import { ratingFromReviews, reviewsFor } from "@/lib/data";
import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/me/profile");
  const params = await searchParams;
  const reviews = await reviewsFor(user.id);
  const rating = ratingFromReviews(reviews);
  const profile = user.profile;

  return (
    <main className="page">
      <div className="container two-col">
        <form className="form-grid panel" action={updateProfileAction}>
          <h1 className="page-title">내 프로필</h1>
          {params.error ? <p className="error">{params.error}</p> : null}
          {params.next ? <p className="notice">필수 프로필을 입력하면 이전 작업으로 돌아갑니다.</p> : null}
          <input type="hidden" name="next" value={params.next ?? "/me/profile"} />
          <label>
            이름
            <input name="name" defaultValue={profile.name ?? ""} required />
          </label>
          <label>
            자기소개
            <textarea name="bio" rows={4} defaultValue={profile.bio ?? ""} />
          </label>
          <label>
            프로필 이미지 URL
            <input name="avatar_url" defaultValue={profile.avatar_url ?? ""} />
          </label>
          {profile.avatar_url ? <img className="profile-avatar" src={profile.avatar_url} alt="" /> : null}
          <label>
            프로필 이미지 업로드
            <input name="avatar" type="file" accept="image/jpeg,image/png,image/webp" />
          </label>
          {profile.role === "client" ? (
            <>
              <label>
                회사명
                <input name="company_name" defaultValue={profile.company_name ?? ""} />
              </label>
              <label>
                사업 분야
                <select
                  name="business_field"
                  defaultValue={
                    profile.business_field && !(BUSINESS_FIELDS as readonly string[]).includes(profile.business_field)
                      ? "기타"
                      : (profile.business_field ?? "")
                  }
                >
                  <option value="">선택</option>
                  {BUSINESS_FIELDS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                기타 사업 분야
                <input
                  name="business_field_other"
                  defaultValue={
                    profile.business_field && !(BUSINESS_FIELDS as readonly string[]).includes(profile.business_field)
                      ? profile.business_field
                      : ""
                  }
                  placeholder="기타를 선택한 경우 입력"
                />
              </label>
              <label>
                웹사이트
                <input name="website" defaultValue={profile.website ?? ""} />
              </label>
            </>
          ) : (
            <>
              <label>
                활동 카테고리
                <select name="category" defaultValue={profile.category ?? ""}>
                  <option value="">선택</option>
                  {FREELANCER_CATEGORIES.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                기술 스택
                <SkillPicker defaultValue={profile.skills} />
              </label>
              <label>
                경력(년)
                <input name="career_years" type="number" defaultValue={profile.career_years ?? 0} />
              </label>
              <label>
                시간당 단가
                <input name="hourly_rate" type="number" defaultValue={profile.hourly_rate ?? 0} />
              </label>
              <label>
                포트폴리오 URL
                <input name="portfolio_url" defaultValue={profile.portfolio_url ?? ""} />
              </label>
              <label>
                포트폴리오 파일
                <input name="portfolio" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" />
              </label>
            </>
          )}
          <button className="btn-sm" type="submit">
            저장
          </button>
        </form>
        <aside className="panel">
          <h2>평균 별점 {rating ? rating.toFixed(1) : "-"}</h2>
          {reviews.map((review) => (
            <article key={review.id}>
              <b>{"★".repeat(review.rating)}</b>
              <p>{review.content}</p>
              <div>
                {review.tags.map((tag) => (
                  <span className="chip" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </aside>
      </div>
    </main>
  );
}
