"use client";

import { useEffect, useState } from "react";
import { rollingImages } from "./intro-data";

export function IntroHero() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % rollingImages.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="box-border mb-[56px] desktop:mb-[98px]">
      <div className="swiper swiper-initialized swiper-horizontal">
        <div
          className="swiper-wrapper intro-hero-track"
          style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
        >
          {rollingImages.map((src, slideIndex) => (
            <div className="swiper-slide intro-hero-slide" key={src}>
              <div className="box-border relative h-[320px] desktop:h-[400px]">
                <img
                  alt={`company-intro-rolling-${slideIndex}`}
                  className="object-cover object-center"
                  src={src}
                  style={{
                    position: "absolute",
                    height: "100%",
                    width: "100%",
                    left: 0,
                    top: 0,
                    right: 0,
                    bottom: 0,
                    color: "transparent",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
