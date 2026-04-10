/**
 * 문서 전체 구조 (Document, Section, SectionDef, DocInfo, DocProperties, FileHeader)
 */

import type { HwpUnit, HwpUnit16 } from './types';
import type { BinData, BinDataContent } from './bin-data';
import type { FootnoteShape } from './footnote';
import type { MasterPage } from './header-footer';
import type { PageDef, PageBorderFill } from './page';
import type { Paragraph } from './paragraph';
import type {
  CharShape,
  ParaShape,
  Style,
  BorderFill,
  Font,
  TabDef,
  Numbering,
  Bullet,
} from './style';

// ─── Enums ──────────────────────────────────────────────

/** 썸네일 이미지 포맷 */
export const enum PreviewImageFormat {
  Bmp = 0,
  Gif = 1,
  Unknown = 2,
}

// ─── Interfaces ─────────────────────────────────────────

/** HWP 문서 전체를 나타내는 최상위 구조체 */
export interface Document {
  /** 파일 헤더 정보 */
  header: FileHeader;
  /** 문서 속성 */
  docProperties: DocProperties;
  /** 문서 정보 (DocInfo 스트림에서 파싱) */
  docInfo: DocInfo;
  /** 본문 구역 리스트 */
  sections: Section[];
  /** 미리보기 데이터 */
  preview: Preview | undefined;
  /** 바이너리 데이터 콘텐츠 (이미지, OLE 등) */
  binDataContent: BinDataContent[];
}

/** 미리보기 데이터 (PrvImage, PrvText 스트림) */
export interface Preview {
  /** 썸네일 이미지 */
  image: PreviewImage | undefined;
  /** 미리보기 텍스트 */
  text: string | undefined;
}

/** 썸네일 이미지 */
export interface PreviewImage {
  /** 이미지 포맷 */
  format: PreviewImageFormat;
  /** 이미지 바이너리 데이터 */
  data: Uint8Array;
}

/** 파일 헤더 정보 (FileHeader 스트림) */
export interface FileHeader {
  /** HWP 버전 */
  version: HwpVersion;
  /** 파일 속성 비트 플래그 */
  flags: number;
  /** 압축 여부 */
  compressed: boolean;
  /** 암호 설정 여부 */
  encrypted: boolean;
  /** 배포용 문서 여부 */
  distribution: boolean;
}

/** HWP 파일 버전 */
export interface HwpVersion {
  major: number;
  minor: number;
  build: number;
  revision: number;
}

/** 문서 속성 (HWPTAG_DOCUMENT_PROPERTIES) */
export interface DocProperties {
  /** 구역 개수 */
  sectionCount: number;
  /** 페이지 시작 번호 */
  pageStartNum: number;
  /** 각주 시작 번호 */
  footnoteStartNum: number;
  /** 미주 시작 번호 */
  endnoteStartNum: number;
  /** 그림 시작 번호 */
  pictureStartNum: number;
  /** 표 시작 번호 */
  tableStartNum: number;
  /** 수식 시작 번호 */
  equationStartNum: number;
  /** 캐럿 위치: 리스트 아이디 */
  caretListId: number;
  /** 캐럿 위치: 문단 아이디 */
  caretParaId: number;
  /** 캐럿 위치: 문단 내 글자 위치 */
  caretCharPos: number;
}

/** 문서 정보 (DocInfo 스트림의 ID 매핑 데이터) */
export interface DocInfo {
  /** 바이너리 데이터 목록 */
  binDataList: BinData[];
  /** 글꼴 목록 (언어별: 한글, 영어, 한자, 일어, 기타, 기호, 사용자) */
  fontFaces: Font[][];
  /** 테두리/배경 목록 */
  borderFills: BorderFill[];
  /** 글자 모양 목록 */
  charShapes: CharShape[];
  /** 탭 정의 목록 */
  tabDefs: TabDef[];
  /** 문단 번호 정의 목록 */
  numberings: Numbering[];
  /** 글머리표 정의 목록 */
  bullets: Bullet[];
  /** 문단 모양 목록 */
  paraShapes: ParaShape[];
  /** 스타일 목록 */
  styles: Style[];
}

/** 본문의 구역 (Section) */
export interface Section {
  /** 구역 정의 */
  sectionDef: SectionDef;
  /** 문단 리스트 */
  paragraphs: Paragraph[];
}

/** 구역 정의 (HWPTAG_CTRL_HEADER - 'secd') */
export interface SectionDef {
  /** 속성 비트 플래그 */
  flags: number;
  /** 단 간격 */
  columnSpacing: HwpUnit16;
  /** 기본 탭 간격 */
  defaultTabSpacing: HwpUnit;
  /** 쪽 번호 (0이면 앞 구역에 이어서) */
  pageNum: number;
  /** 쪽 번호 종류 (0=이어서, 1=홀수, 2=짝수) */
  pageNumType: number;
  /** 그림 번호 */
  pictureNum: number;
  /** 표 번호 */
  tableNum: number;
  /** 수식 번호 */
  equationNum: number;
  /** 용지 설정 */
  pageDef: PageDef;
  /** 각주 모양 */
  footnoteShape: FootnoteShape;
  /** 미주 모양 */
  endnoteShape: FootnoteShape;
  /** 쪽 테두리/배경 */
  pageBorderFill: PageBorderFill;
  /** 머리말 감추기 */
  hideHeader: boolean;
  /** 꼬리말 감추기 */
  hideFooter: boolean;
  /** 바탕쪽 감추기 */
  hideMasterPage: boolean;
  /** 테두리 감추기 */
  hideBorder: boolean;
  /** 배경 감추기 */
  hideFill: boolean;
  /** 빈 줄 감추기 */
  hideEmptyLine: boolean;
  /** 텍스트 방향 (0: 가로, 1: 세로) */
  textDirection: number;
  /** 개요 번호 ID (1-based) */
  outlineNumberingId: number;
  /** 추가 쪽 테두리/배경 */
  extraPageBorderFills: PageBorderFill[];
  /** 바탕쪽 */
  masterPages: MasterPage[];
}
