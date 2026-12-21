"use client";

import { useMemo, useRef, useState } from "react";
import { CATEGORIES, SKILL_OPTIONS } from "@/lib/constants";
import type { Project } from "@/lib/types";

function isoDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export function ProjectForm({
  action,
  project,
  submitLabel,
  defaultBudget,
}: {
  action: (formData: FormData) => Promise<void>;
  project?: Project;
  submitLabel: string;
  defaultBudget?: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(1);
  const startDefault = useMemo(
    () => project?.recruit_start_at.slice(0, 10) ?? isoDate(0),
    [project],
  );
  const endDefault = useMemo(
    () => project?.recruit_end_at.slice(0, 10) ?? isoDate(14),
    [project],
  );

  function goNext() {
    const root = formRef.current;
    if (!root) return;
    const fields = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      `[data-step="${step}"] input, [data-step="${step}"] textarea, [data-step="${step}"] select`,
    );
    for (const field of fields) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return;
      }
    }
    setStep((value) => value + 1);
  }

  return (
    <form ref={formRef} className="form-grid panel" action={action}>
      {project ? <input type="hidden" name="id" value={project.id} /> : null}
      <div className="step-nav" aria-label="등록 단계">
        <span className={step === 1 ? "on" : ""}>1. 기본 정보</span>
        <span className={step === 2 ? "on" : ""}>2. 일정 및 예산</span>
        <span className={step === 3 ? "on" : ""}>3. 기술 스택</span>
      </div>

      <div hidden={step !== 1} className="form-grid" data-step="1">
        <label>
          제목
          <input name="title" required defaultValue={project?.title} />
        </label>
        <label>
          설명
          <textarea name="description" required rows={6} defaultValue={project?.description} />
        </label>
        <label>
          카테고리
          <select name="category" defaultValue={project?.category ?? CATEGORIES[0]}>
            {CATEGORIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>

      <div hidden={step !== 2} className="form-grid" data-step="2">
        <label>
          모집 시작일
          <input name="recruit_start_at" type="date" required defaultValue={startDefault} />
        </label>
        <label>
          모집 마감일
          <input name="recruit_end_at" type="date" required defaultValue={endDefault} />
        </label>
        <label>
          예산(원)
          <input name="budget" type="number" required defaultValue={project?.budget ?? defaultBudget ?? 3000000} />
        </label>
        <label>
          예상 기간(일)
          <input name="duration_days" type="number" required defaultValue={project?.duration_days ?? 30} />
        </label>
      </div>

      <div hidden={step !== 3} className="form-grid" data-step="3">
        <label>
          기술 (쉼표로 구분)
          <input name="skills" defaultValue={project?.skills.join(", ")} placeholder={SKILL_OPTIONS.slice(0, 4).join(", ")} />
        </label>
      </div>

      <div className="row-actions">
        {step > 1 ? (
          <button className="btn-line" type="button" onClick={() => setStep((value) => value - 1)}>
            이전
          </button>
        ) : null}
        {step < 3 ? (
          <button className="btn-sm" type="button" onClick={goNext}>
            다음
          </button>
        ) : (
          <button className="btn-sm" type="submit">
            {submitLabel}
          </button>
        )}
      </div>
    </form>
  );
}
