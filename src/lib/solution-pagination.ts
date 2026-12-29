const PAGE_SIZE = 12;
const ACTIVE_PAGE = "flex size-10 justify-center rounded-xl p-2 bg-primary-50 text-primary";
const IDLE_PAGE = "text-w-gray-700 flex size-10 justify-center rounded-xl p-2 hover:bg-w-gray-50";

function extractCards(markup: string) {
  return [...markup.matchAll(/<a\s+href="\/projects\/new">[\s\S]*?<\/a>/g)].map((match) => match[0]);
}

function replaceGridCards(html: string, cards: string[]) {
  const marker = html.indexOf("desktop:grid-cols-3");
  if (marker < 0) return html;
  const openEnd = html.indexOf(">", marker);
  const pager = html.indexOf('<div data-testid="design-system-pagination"', openEnd);
  if (openEnd < 0 || pager < 0) return html;
  const gridClose = html.lastIndexOf("</div>", pager);
  if (gridClose < openEnd) return html;
  return `${html.slice(0, openEnd + 1)}${cards.join("")}${html.slice(gridClose)}`;
}

function pagerInner(html: string) {
  const start = html.indexOf('<div data-testid="design-system-pagination"');
  if (start < 0) return "";
  const openEnd = html.indexOf(">", start);
  const end = html.indexOf("</div>", openEnd);
  return openEnd >= 0 && end > openEnd ? html.slice(openEnd + 1, end) : "";
}

function arrowSvg(pager: string, testId: string) {
  const start = pager.indexOf(`data-testid="${testId}"`);
  if (start < 0) return "";
  const openEnd = pager.indexOf(">", start);
  const end = pager.indexOf("</button>", openEnd);
  return openEnd >= 0 && end > openEnd ? pager.slice(openEnd + 1, end) : "";
}

function replacePager(html: string, page: number, totalPages: number) {
  const start = html.indexOf('<div data-testid="design-system-pagination"');
  if (start < 0) return html;
  const openEnd = html.indexOf(">", start);
  const end = html.indexOf("</div>", openEnd);
  if (openEnd < 0 || end < 0) return html;

  const current = pagerInner(html);
  const leftSvg = arrowSvg(current, "design-system-pagination-left-arrow");
  const rightSvg = arrowSvg(current, "design-system-pagination-right-arrow");
  const buttons = [
    `<button class="p-3${page <= 1 ? " invisible" : ""}" data-testid="design-system-pagination-left-arrow">${leftSvg}</button>`,
  ];
  for (let index = 1; index <= totalPages; index += 1) {
    const active = index === page;
    buttons.push(
      `<button class="${active ? ACTIVE_PAGE : IDLE_PAGE}" data-testid="page-${index}"><span class="tracking-default typo-body14${active ? " font-medium" : ""}">${index}</span></button>`,
    );
  }
  buttons.push(
    `<button class="p-3${page >= totalPages ? " invisible" : ""}" data-testid="design-system-pagination-right-arrow">${rightSvg}</button>`,
  );
  return `${html.slice(0, openEnd + 1)}${buttons.join("")}${html.slice(end)}`;
}

export function paginateSolutionMarkup(html: string, extraHtml: string, page: number) {
  const cards = [...extractCards(html), ...extractCards(extraHtml)];
  if (cards.length === 0) return html;
  const totalPages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
  const current = Math.min(Math.max(1, page), totalPages);
  const slice = cards.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  return replacePager(replaceGridCards(html, slice), current, totalPages);
}
