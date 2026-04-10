/**
 * 문단 (Paragraph, CharShapeRef, LineSeg, RangeTag, FieldRange)
 */

import type { Control } from './control';

// ─── Enums ──────────────────────────────────────────────

/** 단 나누기 종류 */
export const enum ColumnBreakType {
  None = 0,
  /** 구역 나누기 */
  Section = 1,
  /** 다단 나누기 */
  MultiColumn = 2,
  /** 쪽 나누기 */
  Page = 3,
  /** 단 나누기 */
  Column = 4,
}

// ─── Data-carrying enum (discriminated union) ───────────

/** 문단 번호 시작 방식 */
export type NumberingRestart =
  | { kind: 'continuePrevious' }
  | { kind: 'newStart'; value: number };

// ─── Interfaces ─────────────────────────────────────────

/** 문단 (HWPTAG_PARA_HEADER + 하위 레코드) */
export interface Paragraph {
  /** 문자 수 (제어 문자 포함) */
  charCount: number;
  /** 컨트롤 마스크 */
  controlMask: number;
  /** 문단 모양 ID 참조 */
  paraShapeId: number;
  /** 문단 스타일 ID 참조 */
  styleId: number;
  /** 단 나누기 종류 */
  columnType: ColumnBreakType;
  /** 문단 텍스트 (UTF-16에서 변환된 문자열) */
  text: string;
  /**
   * 텍스트 문자별 UTF-16 코드 유닛 위치
   * charOffsets[i] = text[i]에 해당하는 원본 UTF-16 코드 유닛 인덱스
   */
  charOffsets: number[];
  /** 글자 모양 변경 위치 목록 */
  charShapes: CharShapeRef[];
  /** 줄 레이아웃 정보 */
  lineSegs: LineSeg[];
  /** 영역 태그 정보 */
  rangeTags: RangeTag[];
  /** 필드 텍스트 범위 */
  fieldRanges: FieldRange[];
  /** 컨트롤 목록 (표, 그림, 각주 등) */
  controls: Control[];
  /** char_count의 최상위 비트 (bit 31) 보존 */
  charCountMsb: boolean;
  /** 원본에 PARA_TEXT 레코드가 존재했는지 */
  hasParaText: boolean;
  /** TAB 확장 데이터 — 각 탭 문자의 7 code unit */
  /** @length each inner array: 7 */
  tabExtended: number[][];
  /** 문단 번호 시작 방식 오버라이드 */
  numberingRestart: NumberingRestart | undefined;
}

/** 글자 모양 참조 (문단 내 위치별 글자 모양) */
export interface CharShapeRef {
  /** 글자 모양이 바뀌는 시작 위치 */
  startPos: number;
  /** 글자 모양 ID */
  charShapeId: number;
}

/** 줄 레이아웃 정보 (HWPTAG_PARA_LINE_SEG) */
export interface LineSeg {
  /** 텍스트 시작 위치 */
  textStart: number;
  /** 줄의 세로 위치 */
  verticalPos: number;
  /** 줄의 높이 */
  lineHeight: number;
  /** 텍스트 부분의 높이 */
  textHeight: number;
  /** 베이스라인까지 거리 */
  baselineDistance: number;
  /** 줄간격 */
  lineSpacing: number;
  /** 컬럼에서의 시작 위치 */
  columnStart: number;
  /** 세그먼트 폭 */
  segmentWidth: number;
  /** 태그 플래그 */
  tag: number;
}

/** 영역 태그 (HWPTAG_PARA_RANGE_TAG) */
export interface RangeTag {
  /** 영역 시작 */
  start: number;
  /** 영역 끝 */
  end: number;
  /** 태그 (상위 8비트: 종류, 하위 24비트: 데이터) */
  tag: number;
}

/** 필드 텍스트 범위 */
export interface FieldRange {
  /** text 문자열 내 시작 인덱스 (포함) */
  startCharIdx: number;
  /** text 문자열 내 끝 인덱스 (미포함) */
  endCharIdx: number;
  /** controls[] 배열 내 인덱스 */
  controlIdx: number;
}
