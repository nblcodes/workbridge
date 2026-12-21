const CATEGORY_ART: Record<string, string> = {
  "IT 서비스": "/images/category-it.svg",
  "업무 시스템": "/images/category-system.svg",
  웹사이트: "/images/category-web.svg",
  AI: "/images/category-ai.svg",
  커머스: "/images/category-commerce.svg",
  클라우드: "/images/category-cloud.svg",
  컨설팅: "/images/category-consulting.svg",
  유지보수: "/images/category-maintain.svg",
  "웹 개발": "/images/category-web.svg",
  디자인: "/images/category-consulting.svg",
};

export function categoryArt(category: string) {
  return CATEGORY_ART[category] ?? "/images/category-it.svg";
}

export function avatarTone(seed: string) {
  const tones = ["#3ba3c7", "#5b8def", "#7b6cf6", "#2f9e8f", "#e08a3c", "#d4657a"];
  let hash = 0;
  for (const char of seed) hash = (hash + char.charCodeAt(0) * 17) % tones.length;
  return tones[hash] ?? tones[0];
}
