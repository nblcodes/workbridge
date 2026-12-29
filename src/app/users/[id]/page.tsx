import { getPublicProfile, ratingFromReviews, reviewsFor } from "@/lib/data";
import { avatarTone, categoryArt } from "@/lib/media";
import { notFound } from "next/navigation";

export default async function PublicProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await getPublicProfile(id);
  if (!profile) notFound();
  const reviews = await reviewsFor(id);
  const rating = ratingFromReviews(reviews);
  const name = profile.name ?? "사용자";
  return (
    <main className="page">
      <div className="container panel profile-panel">
        <img className="detail-cover" src={categoryArt(profile.category ?? "IT 서비스")} alt="" />
        <div className="client-mini" style={{ marginBottom: 16 }}>
          {profile.avatar_url ? (
            <img className="profile-avatar" src={profile.avatar_url} alt="" />
          ) : (
            <span className="avatar-dot lg" style={{ background: avatarTone(name) }}>
              {name.slice(0, 1)}
            </span>
          )}
          <div>
            <h1 className="page-title" style={{ marginBottom: 4 }}>
              {name}
            </h1>
            <p className="page-sub" style={{ marginBottom: 0 }}>
              {profile.role === "client" ? profile.company_name : profile.category} · 평균 별점{" "}
              {rating ? rating.toFixed(1) : "-"}
            </p>
          </div>
        </div>
        <p>{profile.bio}</p>
        <div>
          {profile.skills.map((skill) => (
            <span className="chip" key={skill}>
              {skill}
            </span>
          ))}
        </div>
        {profile.portfolio_url ? (
          <p>
            <a href={profile.portfolio_url}>포트폴리오</a>
          </p>
        ) : null}
        <h2>리뷰</h2>
        {reviews.length === 0 ? <p className="muted">아직 등록된 리뷰가 없습니다.</p> : null}
        {reviews.map((review) => (
          <article className="review-item" key={review.id}>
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
      </div>
    </main>
  );
}
