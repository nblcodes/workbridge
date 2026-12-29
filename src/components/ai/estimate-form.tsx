"use client";

import { useActionState } from "react";
import { estimateAction } from "@/app/actions";

export function EstimateForm({ defaultPrompt = "", projectId }: { defaultPrompt?: string; projectId?: string }) {
  const [state, action, pending] = useActionState(estimateAction, { error: null, prompt: defaultPrompt });

  return (
    <form className="form-grid" action={action}>
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      {projectId ? <input type="hidden" name="project_id" value={projectId} /> : null}
      <label>
        프로젝트 설명
        <textarea
          key={state.prompt}
          name="prompt"
          rows={8}
          required
          minLength={10}
          maxLength={4000}
          defaultValue={state.prompt}
          placeholder="예: 헬스장 회원이 PT를 예약하고 결제하는 앱이 필요합니다. 트레이너용 일정 관리와 관리자 화면도 있어야 합니다."
        />
      </label>
      <button className="btn-sm" type="submit" disabled={pending}>
        {pending ? "분석하는 중..." : "분석하기"}
      </button>
      {pending ? (
        <p className="ai-progress" role="status">
          비슷한 프로젝트와 프리랜서 단가를 조회해 계산하고 있습니다. 최대 1분 정도 걸릴 수 있습니다.
        </p>
      ) : null}
    </form>
  );
}
