/**
 * 표 (Table, Cell, TableZone)
 */

import type { HwpUnit, HwpUnit16, Padding } from './types';
import type { Paragraph } from './paragraph';
import type { Caption, CommonObjAttr } from './shape';

// ─── Enums ──────────────────────────────────────────────

/** 표 쪽 나눔 종류 */
export const enum TablePageBreak {
  /** 나누지 않음 */
  None = 0,
  /** 셀 단위로 나눔 — 행 내부 분할 허용 */
  CellBreak = 1,
  /** 나눔 — 행 경계에서만 나눔 */
  RowBreak = 2,
}

/** 세로 정렬 */
export const enum VerticalAlign {
  Top = 0,
  Center = 1,
  Bottom = 2,
}

// ─── Interfaces ─────────────────────────────────────────

/** 표 개체 (HWPTAG_TABLE) */
export interface Table {
  /** 속성 비트 플래그 */
  attr: number;
  /** 행 수 */
  rowCount: number;
  /** 열 수 */
  colCount: number;
  /** 셀 간격 */
  cellSpacing: HwpUnit16;
  /** 안쪽 여백 */
  padding: Padding;
  /** 행별 셀 수 */
  rowSizes: HwpUnit16[];
  /** 테두리/배경 ID 참조 */
  borderFillId: number;
  /** 영역 속성 목록 */
  zones: TableZone[];
  /** 셀 목록 (행 우선 순서) */
  cells: Cell[];
  /**
   * 2D 그리드 인덱스: grid[row * colCount + col] = cellIdx | undefined
   * 병합 셀의 span 영역 전체가 앵커 셀 인덱스를 가리킴
   */
  cellGrid: (number | undefined)[];
  /** 쪽 경계에서 나눔 */
  pageBreak: TablePageBreak;
  /** 제목 줄 자동 반복 */
  repeatHeader: boolean;
  /** 캡션 정보 */
  caption: Caption | undefined;
  /** 공통 객체 속성 (위치, 배치, 크기 등) */
  common: CommonObjAttr;
  /** 바깥 여백 */
  outerMarginLeft: number;
  outerMarginRight: number;
  outerMarginTop: number;
  outerMarginBottom: number;
}

/** 표 영역 속성 */
export interface TableZone {
  /** 시작 열 주소 */
  startCol: number;
  /** 시작 행 주소 */
  startRow: number;
  /** 끝 열 주소 */
  endCol: number;
  /** 끝 행 주소 */
  endRow: number;
  /** 테두리/배경 ID 참조 */
  borderFillId: number;
}

/** 표 셀 (HWPTAG_LIST_HEADER + 셀 속성) */
export interface Cell {
  /** 셀 열 주소 (0부터 시작) */
  col: number;
  /** 셀 행 주소 (0부터 시작) */
  row: number;
  /** 열 병합 개수 */
  colSpan: number;
  /** 행 병합 개수 */
  rowSpan: number;
  /** 셀 폭 */
  width: HwpUnit;
  /** 셀 높이 */
  height: HwpUnit;
  /** 셀 여백 */
  padding: Padding;
  /** 테두리/배경 ID 참조 */
  borderFillId: number;
  /** 셀 내 문단 리스트 */
  paragraphs: Paragraph[];
  /** LIST_HEADER의 텍스트 영역 폭 참조 */
  listHeaderWidthRef: number;
  /** 텍스트 방향 (0: 가로, 1: 세로) */
  textDirection: number;
  /** 세로 정렬 */
  verticalAlign: VerticalAlign;
  /** 안 여백 지정 여부 */
  applyInnerMargin: boolean;
  /** 제목 셀 여부 */
  isHeader: boolean;
  /** 셀 필드 이름 */
  fieldName: string | undefined;
}
