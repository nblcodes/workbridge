"use client";

import { useMemo, useState } from "react";
import { SKILL_OPTIONS } from "@/lib/constants";

export function SkillPicker({
  name = "skills",
  defaultValue = [],
}: {
  name?: string;
  defaultValue?: string[];
}) {
  const [selected, setSelected] = useState<string[]>(defaultValue);
  const [custom, setCustom] = useState("");
  const options = useMemo(
    () => [...new Set([...SKILL_OPTIONS, ...selected])],
    [selected],
  );

  function toggle(skill: string) {
    setSelected((current) =>
      current.includes(skill) ? current.filter((item) => item !== skill) : [...current, skill],
    );
  }

  function addCustom() {
    const value = custom.trim();
    if (!value) return;
    setSelected((current) => (current.includes(value) ? current : [...current, value]));
    setCustom("");
  }

  return (
    <div className="skill-picker">
      <input type="hidden" name={name} value={selected.join(", ")} />
      <div className="skill-picker-options">
        {options.map((skill) => (
          <button
            key={skill}
            type="button"
            className={selected.includes(skill) ? "chip on" : "chip"}
            onClick={() => toggle(skill)}
          >
            {skill}
          </button>
        ))}
      </div>
      <div className="skill-picker-custom">
        <input
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
          placeholder="목록에 없는 기술 추가"
        />
        <button className="btn-line" type="button" onClick={addCustom}>
          추가
        </button>
      </div>
    </div>
  );
}
