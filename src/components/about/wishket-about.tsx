import { IntroHero } from "./intro-hero";
import { IntroHistory } from "./intro-history";
import { IntroMap } from "./intro-map";
import { IntroProductMock } from "./intro-product-mock";

export function WishketAbout() {
  return (
    <div className="wb-intro antialiased">
      <div className="box-border mt-[60px] pt-6 desktop:mt-0 desktop:pt-12">
        <div className="box-border">
          <div className="box-border mb-[80px] desktop:mb-[100px]">
            <div className="max-w-container auto-cols-1fr desktop:gap-x-6 desktop:px-9 mx-auto grid w-full gap-x-5 px-5 grid-areas-default-mobile tablet:grid-areas-default-tablet desktop:grid-areas-default-desktop">
              <div className="box-border grid-in-content relative flex w-full flex-col">
                <span className="tracking-default typo-body16 mb-2 text-center font-bold text-primary desktop:text-start">
                  WorkBridge 소개
                </span>
                <span className="tracking-default typo-subTitle20 desktop:typo-title32 whitespace-pre-line text-center font-medium text-w-gray-900 desktop:whitespace-normal desktop:text-start">
                  {"세상이 일하는 방식을\n 변화시키는 사람들"}
                </span>
                <div className="box-border absolute top-[120px] z-10 h-[96px] w-[320px] max-desktop:hidden">
                  <span className="wb-intro-wordmark">WorkBridge</span>
                </div>
                <div className="box-border absolute left-[calc(50%-100px)] top-[135px] z-10 h-[60px] w-[200px] desktop:hidden">
                  <span className="wb-intro-wordmark wb-intro-wordmark-mobile">WorkBridge</span>
                </div>
              </div>
            </div>
          </div>

          <IntroHero />

          <div className="box-border mb-[68px] desktop:mb-[100px]">
            <div className="max-w-container auto-cols-1fr desktop:gap-x-6 desktop:px-9 mx-auto grid w-full gap-x-5 px-5 grid-areas-default-mobile tablet:grid-areas-default-tablet desktop:grid-areas-default-desktop">
              <div className="box-border grid-in-content flex flex-col gap-12 desktop:gap-20">
                <div className="box-border flex flex-col desktop:flex-row desktop:gap-10">
                  <div className="box-border mb-8 flex flex-1 flex-col text-w-gray-900 desktop:mb-0">
                    <span className="tracking-default typo-body16 mb-2 font-bold">ABOUT WORKBRIDGE</span>
                    <span className="tracking-default typo-subTitle20 desktop:typo-title32 mb-4 whitespace-pre-wrap font-light desktop:mb-6">
                      세상이 일하는 방식을 더 행복하게
                    </span>
                    <span className="tracking-default typo-body16 mb-3 font-light desktop:mb-4 desktop:whitespace-pre-wrap">
                      {"IT 기술의 발달로 일하는 방식이 변화하고 있습니다.\n우리가 맞이할 미래의 일하는 방식은 과거와 같지 않을 것입니다."}
                    </span>
                    <span className="tracking-default typo-body16 font-light desktop:whitespace-pre-wrap">
                      {"WorkBridge는 계속해서 변화하는 사회와 시장의 문제를 앞장서서 해결하며,\n세상이 일하는 방식을 더 행복하게 변화시키고자 합니다."}
                    </span>
                  </div>
                  <div className="box-border flex flex-1 justify-center">
                    <img alt="company-intro-about0" height={260} src="/wishket/intro/about_0.png" width={480} />
                  </div>
                </div>
                <div className="box-border flex flex-col desktop:gap-10 desktop:flex-row-reverse">
                  <div className="box-border mb-8 flex flex-1 flex-col text-w-gray-900 desktop:mb-0">
                    <span className="tracking-default typo-subTitle20 desktop:typo-title32 mb-4 whitespace-pre-wrap font-light desktop:mb-6">
                      {"우리는 IT 아웃소싱 시장의\n거래 방식을 혁신하고 있습니다."}
                    </span>
                    <span className="tracking-default typo-body16 mb-3 font-light desktop:mb-4 desktop:whitespace-pre-wrap">
                      {"WorkBridge는 소프트웨어 전문가/회사와 기업을 연결하여\n기업의 디지털 기술을 활용한 비즈니스 혁신을 돕고 있습니다."}
                    </span>
                    <span className="tracking-default typo-body16 font-light desktop:whitespace-pre-wrap">
                      {"더 빠르고, 더 편리하고, 더 정확한 방법으로\n소프트웨어를 거래할 수 있는 플랫폼을 만들고 있습니다."}
                    </span>
                  </div>
                  <div className="box-border flex flex-1 justify-center">
                    <img alt="company-intro-about1" height={260} src="/wishket/intro/about_1.png" width={480} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="box-border bg-w-bluegray-10 pb-[60px] pt-12 desktop:pb-[100px] desktop:pt-[70px]">
            <div className="max-w-container auto-cols-1fr desktop:gap-x-6 desktop:px-9 mx-auto grid w-full gap-x-5 px-5 grid-areas-default-mobile tablet:grid-areas-default-tablet desktop:grid-areas-default-desktop">
              <div className="box-border grid-in-content">
                <div className="box-border mb-8 desktop:mb-[60px]">
                  <div className="box-border flex flex-col gap-2 text-w-gray-900">
                    <span className="tracking-default typo-body16 font-bold">HISTORY</span>
                    <span className="tracking-default typo-subTitle18 desktop:typo-title32 whitespace-normal break-keep font-light max-desktop:text-[22px] desktop:whitespace-pre-wrap">
                      {"10만 기업이 선택한 IT 아웃소싱 플랫폼\nWorkBridge는 시장의 미래를 만들어가고 있습니다."}
                    </span>
                  </div>
                </div>
                <IntroHistory />
              </div>
            </div>
          </div>

          <div className="box-border mb-[48px] desktop:mb-[100px]">
            <div className="wb-intro-product box-border px-6 pb-[60px] pt-12 text-w-white desktop:px-0 desktop:py-10 relative">
              <div className="max-w-container auto-cols-1fr desktop:gap-x-6 desktop:px-9 mx-auto grid w-full gap-x-5 grid-areas-intro-safety-banner-mobile px-0 desktop:grid-areas-intro-safety-banner-desktop">
                <div className="box-border grid-in-title flex flex-col gap-2 max-desktop:mb-8 desktop:pt-10">
                  <span className="tracking-default typo-body16 font-bold">PRODUCT</span>
                  <span className="tracking-default typo-subTitle18 desktop:typo-title32 font-light max-desktop:text-[22px] desktop:whitespace-pre-wrap">
                    {"빠르고 안전한\nIT 아웃소싱 플랫폼"}
                  </span>
                </div>
                <div className="box-border grid-in-description">
                  <div className="box-border flex flex-col">
                    <span className="wb-intro-logo mb-3">workbridge</span>
                    <span className="tracking-default typo-body14">기업의 프로젝트와 개발회사 & 프리랜서를 이어주는</span>
                    <span className="tracking-default typo-body14 font-bold">온라인 IT 아웃소싱 플랫폼 WorkBridge</span>
                  </div>
                </div>
                <div className="box-border grid-in-image flex size-full items-center desktop:justify-end">
                  <div className="box-border max-desktop:hidden">
                    <IntroProductMock variant="desktop" />
                  </div>
                  <div className="box-border aspect-3/2 mb-6 desktop:hidden">
                    <IntroProductMock variant="mobile" />
                  </div>
                </div>
              </div>
              <img
                alt="배너 배경 이미지"
                className="z-[-1]"
                src="/wishket/intro/safety_banner_bg.png"
                style={{
                  position: "absolute",
                  height: "100%",
                  width: "100%",
                  left: 0,
                  top: 0,
                  right: 0,
                  bottom: 0,
                  color: "transparent",
                  objectFit: "cover",
                }}
              />
            </div>
          </div>

          <div className="box-border mb-[60px] desktop:mb-[100px]">
            <div className="max-w-container auto-cols-1fr desktop:gap-x-6 desktop:px-9 mx-auto grid w-full gap-x-5 px-5 grid-areas-default-mobile tablet:grid-areas-default-tablet desktop:grid-areas-default-desktop">
              <div className="box-border grid-in-content flex flex-col gap-8 desktop:gap-[60px]">
                <div className="box-border flex flex-col gap-2 text-w-gray-900">
                  <span className="tracking-default typo-body16 font-bold">CLIENTS</span>
                  <span className="tracking-default typo-subTitle18 desktop:typo-title32 whitespace-normal break-keep font-light max-desktop:text-[22px] desktop:whitespace-pre-wrap">
                    {"국내 유수의 스타트업부터 글로벌 대기업까지\n빠르게 성장하는 6만여 개 기업의 디지털 혁신에 WorkBridge가 함께 하고 있습니다."}
                  </span>
                </div>
                <div className="box-border max-desktop:hidden">
                  <img alt="회사로고" height={500} src="/wishket/intro/company_logo_desktop.png" width={1200} />
                </div>
                <div className="box-border desktop:hidden">
                  <img alt="회사로고" height={1600} src="/wishket/intro/company_logo_mobile.png" width={960} />
                </div>
              </div>
            </div>
          </div>

          <div className="box-border mb-[60px] desktop:mb-[100px]">
            <div className="max-w-container auto-cols-1fr desktop:gap-x-6 desktop:px-9 mx-auto grid w-full gap-x-5 px-5 grid-areas-default-mobile tablet:grid-areas-default-tablet desktop:grid-areas-default-desktop">
              <div className="box-border grid-in-content flex flex-col gap-8 desktop:relative desktop:min-h-[616px] desktop:gap-6">
                <div className="box-border flex flex-col gap-2 text-w-gray-900">
                  <span className="tracking-default typo-body16 font-bold">CONTACT US</span>
                  <span className="tracking-default typo-subTitle18 desktop:typo-title32 font-light max-desktop:whitespace-pre-wrap max-desktop:text-[22px]">
                    {"편하게 연락주세요,\n커피 한잔 해요!"}
                  </span>
                </div>
                <div className="box-border max-desktop:hidden">
                  <IntroMap variant="desktop" />
                </div>
                <div className="box-border aspect-3/2 -mx-5 desktop:hidden">
                  <IntroMap variant="mobile" />
                </div>
                <div className="box-border flex flex-col gap-6 bg-w-white desktop:absolute desktop:right-[60px] desktop:top-[180px] desktop:max-w-[440px] desktop:gap-8 desktop:rounded-lg desktop:p-8 desktop:shadow-xl">
                  <div className="box-border flex flex-col text-w-gray-900">
                    <span className="tracking-default typo-body14 desktop:typo-body16 mb-2 font-medium">
                      WorkBridge 고객센터
                    </span>
                    <span className="tracking-default typo-body16 desktop:typo-subTitle18 font-light">
                      전화: <a href="tel:02-1234-5678">02-1234-5678</a>
                    </span>
                    <span className="tracking-default typo-body16 desktop:typo-subTitle18 font-light">
                      메일: <a href="mailto:help@workbridge.kr">help@workbridge.kr</a>
                    </span>
                  </div>
                  <div className="box-border flex flex-col text-w-gray-900">
                    <span className="tracking-default typo-body14 desktop:typo-body16 mb-2 font-medium">
                      WorkBridge 위치
                    </span>
                    <span className="tracking-default typo-body16 desktop:typo-subTitle18 font-light">
                      서울특별시 강남구 테헤란로 123
                    </span>
                    <span className="tracking-default typo-body16 desktop:typo-subTitle18 font-light">
                      ㈜WorkBridge
                    </span>
                  </div>
                  <a
                    className="w-fit"
                    href="https://map.naver.com/p/search/서울특별시 강남구 테헤란로 123"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <div className="box-border flex items-center gap-1 rounded-[4px] border px-4 py-1">
                      <span className="tracking-default typo-body14 text-w-gray-600">길찾기</span>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                          d="M4 12L12 4"
                          stroke="#8C8C8C"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M12 4H6M12 4V10"
                          stroke="#8C8C8C"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </a>
                  <div className="box-border">
                    <div
                      className="shrink-0 h-px w-full bg-w-gray-200 mb-4"
                      data-testid="design-system-divider"
                      role="separator"
                    />
                    <div className="box-border flex flex-col">
                      <ul className="flex list-disc flex-col gap-1 pl-3">
                        <li className="typo-caption12 text-w-orange-500 marker:text-[11px]">
                          방문 전 고객센터로 연락 주시면 안내해 드립니다.
                        </li>
                        <li className="typo-caption12 text-w-gray-500 marker:text-[11px]">
                          대중교통 이용을 권장하며, 자가용 이용 시 <span className="font-bold">인근 주차장</span>을
                          이용하실 수 있습니다.
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
