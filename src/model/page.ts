/**
 * 페이지 레이아웃 (PageDef, ColumnDef, PageBorderFill, PageAreas)
 */

import type { ColorRef, HwpUnit, HwpUnit16, Rect } from './types';

// ─── Enums ──────────────────────────────────────────────

/** 제책 방법 */
export const enum BindingMethod {
  /** 한쪽 편집 */
  SingleSided = 0,
  /** 맞쪽 편집 */
  DuplexSided = 1,
  /** 위로 넘기기 */
  TopFlip = 2,
}

/** 단 종류 */
export const enum ColumnType {
  Normal = 0,
  /** 배분 (단 너비를 균등 배분) */
  Distribute = 1,
  /** 평행 (왼쪽부터 순서대로) */
  Parallel = 2,
}

/** 단 방향 */
export const enum ColumnDirection {
  LeftToRight = 0,
  RightToLeft = 1,
}

// ─── Interfaces ─────────────────────────────────────────

/** 용지 설정 (HWPTAG_PAGE_DEF) */
export interface PageDef {
  /** 용지 가로 크기 */
  width: HwpUnit;
  /** 용지 세로 크기 */
  height: HwpUnit;
  /** 왼쪽 여백 */
  marginLeft: HwpUnit;
  /** 오른쪽 여백 */
  marginRight: HwpUnit;
  /** 위 여백 */
  marginTop: HwpUnit;
  /** 아래 여백 */
  marginBottom: HwpUnit;
  /** 머리말 여백 */
  marginHeader: HwpUnit;
  /** 꼬리말 여백 */
  marginFooter: HwpUnit;
  /** 제본 여백 */
  marginGutter: HwpUnit;
  /** 속성 비트 플래그 */
  attr: number;
  /** 용지 방향 (true: 가로, false: 세로) */
  landscape: boolean;
  /** 제책 방법 */
  binding: BindingMethod;
}

/** 쪽 테두리/배경 (HWPTAG_PAGE_BORDER_FILL) */
export interface PageBorderFill {
  /** 속성 비트 플래그 */
  attr: number;
  /** 왼쪽 간격 */
  spacingLeft: HwpUnit16;
  /** 오른쪽 간격 */
  spacingRight: HwpUnit16;
  /** 위쪽 간격 */
  spacingTop: HwpUnit16;
  /** 아래쪽 간격 */
  spacingBottom: HwpUnit16;
  /** 테두리/배경 ID 참조 */
  borderFillId: number;
}

/** 단 정의 ('cold' 컨트롤) */
export interface ColumnDef {
  /** 단 종류 */
  columnType: ColumnType;
  /** 단 수 */
  columnCount: number;
  /** 단 방향 */
  direction: ColumnDirection;
  /** 단 너비 동일하게 */
  sameWidth: boolean;
  /** 단 간격 */
  spacing: HwpUnit16;
  /** 단별 너비 목록 (sameWidth가 false일 때) */
  widths: HwpUnit16[];
  /** 단별 간격 목록 (sameWidth가 false일 때) */
  gaps: HwpUnit16[];
  /** widths/gaps가 비례값(true)인지 절대 HWPUNIT(false)인지 */
  proportionalWidths: boolean;
  /** 구분선 종류 */
  separatorType: number;
  /** 구분선 굵기 */
  separatorWidth: number;
  /** 구분선 색상 */
  separatorColor: ColorRef;
}

/** 페이지 렌더링에 필요한 계산된 영역 정보 */
export interface PageAreas {
  /** 머리말 영역 */
  headerArea: Rect;
  /** 본문 영역 */
  bodyArea: Rect;
  /** 단별 본문 영역 */
  columnAreas: Rect[];
  /** 각주 영역 */
  footnoteArea: Rect;
  /** 꼬리말 영역 */
  footerArea: Rect;
}
