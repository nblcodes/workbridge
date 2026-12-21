"use client";

import { useEffect, useState } from "react";
import { desktopYears, historyItems, mobileYears } from "./intro-data";

function yearForIndex(index: number, years: number[]) {
  const year = historyItems[index]?.year ?? years[0];
  return [...years].reverse().find((item) => item <= year) ?? years[0];
}

function YearMarks({
  years,
  activeYear,
  onSelect,
}: {
  years: number[];
  activeYear: number;
  onSelect: (year: number) => void;
}) {
  return years.map((year) => {
    const active = year === activeYear;
    return (
      <button
        className="box-border z-1 flex flex-1 cursor-pointer flex-col items-center gap-2"
        key={year}
        type="button"
        onClick={() => onSelect(year)}
      >
        <div
          className={
            active
              ? "box-border size-3 rounded-full border-2 border-primary-500 bg-primary-500"
              : "box-border size-3 rounded-full border-2 border-w-bluegray-10 bg-w-bluegray-100"
          }
        />
        <span className="tracking-default typo-body14 font-bold text-w-gray-300">{year}</span>
      </button>
    );
  });
}

export function IntroHistory() {
  const [index, setIndex] = useState(0);
  const [slideWidth, setSlideWidth] = useState(300);

  useEffect(() => {
    const update = () => {
      const desktop = window.innerWidth >= 960;
      const width = desktop
        ? Math.min(300, Math.max(260, window.innerWidth * 0.3))
        : Math.min(300, Math.max(260, window.innerWidth * 0.8));
      setSlideWidth(width);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const maxIndex = Math.max(0, historyItems.length - 1);
  const offset = index * (slideWidth + 32);

  const goToYear = (year: number) => {
    const next = historyItems.findIndex((item) => item.year >= year);
    setIndex(next < 0 ? 0 : next);
  };

  return (
    <>
      <div className="box-border relative -mx-5 desktop:mx-0 desktop:px-[70px]">
        <div className="swiper swiper-initialized swiper-horizontal">
          <div
            className="swiper-wrapper intro-history-track"
            style={{ transform: `translate3d(-${offset}px, 0, 0)` }}
          >
            {historyItems.map((item) => (
              <div
                className="swiper-slide intro-history-slide w-[clamp(260px,80vw,300px)]! desktop:!w-[clamp(260px,30vw,300px)]"
                key={`${item.date}-${item.title}`}
                style={{ width: slideWidth }}
              >
                <div className="box-border flex h-fit max-w-[300px] flex-col items-start justify-center">
                  <img
                    alt={item.date}
                    className="mb-4 rounded-xl"
                    height={600}
                    src={item.image}
                    width={800}
                  />
                  <span className="tracking-default typo-body16 mb-2 break-keep font-medium text-w-gray-900">
                    {item.title}
                  </span>
                  <span className="tracking-default typo-body13 text-w-gray-600">{item.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="box-border max-desktop:hidden intro-history-nav">
          <button
            aria-label="다음 연혁"
            className="box-border absolute left-[calc(100%-12px)] top-[120px] cursor-pointer"
            type="button"
            onClick={() => setIndex((current) => Math.min(maxIndex, current + 1))}
          >
            <div className="box-border flex size-12 items-center justify-center rounded-full border bg-w-white">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                className="scale-125 text-w-gray-500"
              >
                <path
                  d="M8.5 19L15.5 12L8.50136 5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </button>
          <button
            aria-label="이전 연혁"
            className="box-border absolute right-[calc(100%-12px)] top-[120px] cursor-pointer"
            type="button"
            onClick={() => setIndex((current) => Math.max(0, current - 1))}
          >
            <div className="box-border flex size-12 items-center justify-center rounded-full border bg-w-white">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                className="scale-125 text-w-gray-500"
              >
                <path
                  d="M15.5 5L8.5 12L15.4986 19"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </button>
        </div>
      </div>
      <div className="box-border relative mt-10 desktop:mt-[60px]">
        <div
          className="shrink-0 w-full bg-w-gray-200 absolute top-[5px] h-0.5"
          data-testid="design-system-divider"
          role="separator"
        />
        <div className="box-border flex w-full justify-center desktop:hidden">
          <YearMarks years={mobileYears} activeYear={yearForIndex(index, mobileYears)} onSelect={goToYear} />
        </div>
        <div className="box-border hidden desktop:flex desktop:w-full desktop:justify-center">
          <YearMarks years={desktopYears} activeYear={yearForIndex(index, desktopYears)} onSelect={goToYear} />
        </div>
      </div>
    </>
  );
}
