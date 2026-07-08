// 한글 도시명 → 로마자 별칭.
// Open-Meteo 지오코딩은 검색 색인이 로마자(ASCII) 기준이라 '여주'·'서울'처럼
// 한글로는 안 잡히는 도시가 있다(반면 '수원'·'부천'은 잡힘). 한글 검색이 실패하면
// 이 맵으로 로마자 재검색을 한다(language=ko로 다시 부르면 한글 라벨이 돌아옴).
export const KO_CITY_ALIAS: Record<string, string> = {
  // 특별·광역시
  서울: "Seoul", 부산: "Busan", 인천: "Incheon", 대구: "Daegu",
  대전: "Daejeon", 광주: "Gwangju", 울산: "Ulsan", 세종: "Sejong",
  // 경기
  수원: "Suwon", 성남: "Seongnam", 용인: "Yongin", 고양: "Goyang",
  부천: "Bucheon", 안산: "Ansan", 안양: "Anyang", 남양주: "Namyangju",
  화성: "Hwaseong", 평택: "Pyeongtaek", 의정부: "Uijeongbu", 시흥: "Siheung",
  파주: "Paju", 김포: "Gimpo", 광명: "Gwangmyeong", 여주: "Yeoju",
  이천: "Icheon", 양평: "Yangpyeong", 오산: "Osan", 구리: "Guri",
  안성: "Anseong", 포천: "Pocheon", 하남: "Hanam", 군포: "Gunpo",
  의왕: "Uiwang", 양주: "Yangju", 동두천: "Dongducheon", 과천: "Gwacheon",
  가평: "Gapyeong", 연천: "Yeoncheon",
  // 강원
  춘천: "Chuncheon", 원주: "Wonju", 강릉: "Gangneung", 속초: "Sokcho",
  동해: "Donghae", 삼척: "Samcheok", 태백: "Taebaek",
  // 충북
  청주: "Cheongju", 충주: "Chungju", 제천: "Jecheon",
  // 충남
  천안: "Cheonan", 아산: "Asan", 서산: "Seosan", 당진: "Dangjin",
  공주: "Gongju", 보령: "Boryeong", 논산: "Nonsan",
  // 전북
  전주: "Jeonju", 군산: "Gunsan", 익산: "Iksan", 정읍: "Jeongeup",
  // 전남
  목포: "Mokpo", 여수: "Yeosu", 순천: "Suncheon", 광양: "Gwangyang", 나주: "Naju",
  // 경북
  포항: "Pohang", 경주: "Gyeongju", 구미: "Gumi", 안동: "Andong",
  경산: "Gyeongsan", 김천: "Gimcheon", 영주: "Yeongju",
  // 경남
  창원: "Changwon", 김해: "Gimhae", 진주: "Jinju", 양산: "Yangsan",
  거제: "Geoje", 통영: "Tongyeong", 사천: "Sacheon", 밀양: "Miryang",
  // 제주
  제주: "Jeju", 서귀포: "Seogwipo",
};

/** 한글 도시명을 별칭 조회용으로 정규화 — 공백 제거 + 접미사(시·군·구·읍·면) 제거 */
export function koCityKey(name: string): string {
  return name.replace(/\s/g, "").replace(/(특별자치시|특별시|광역시|특별자치도)$/,"").replace(/(시|군|구|읍|면)$/, "");
}
