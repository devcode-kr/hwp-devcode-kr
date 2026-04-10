/**
 * 각주/미주 (Footnote, Endnote, FootnoteShape)
 */

import type { ColorRef, HwpUnit16 } from './types';
import type { Paragraph } from './paragraph';

// ─── Enums ──────────────────────────────────────────────

/** 번호 형식 */
export const enum NumberFormat {
  Digit = 0,                // 1, 2, 3
  CircledDigit = 1,         // ①, ②, ③
  UpperRoman = 2,           // I, II, III
  LowerRoman = 3,           // i, ii, iii
  UpperAlpha = 4,           // A, B, C
  LowerAlpha = 5,           // a, b, c
  CircledUpperAlpha = 6,    // Ⓐ, Ⓑ, Ⓒ
  CircledLowerAlpha = 7,    // ⓐ, ⓑ, ⓒ
  HangulSyllable = 8,      // 가, 나, 다
  CircledHangulSyllable = 9,// ㉮, ㉯, ㉰
  HangulJamo = 10,          // ㄱ, ㄴ, ㄷ
  CircledHangulJamo = 11,   // ㉠, ㉡, ㉢
  HangulDigit = 12,         // 일, 이, 삼
  HanjaDigit = 13,          // 一, 二, 三
  CircledHanjaDigit = 14,
  HanjaGapEul = 15,         // 갑, 을, 병
  HanjaGapEulHanja = 16,    // 甲, 乙, 丙
  FourSymbol = 17,
  UserChar = 18,
}

/** 번호 매기기 방식 */
export const enum FootnoteNumbering {
  /** 앞 구역에 이어서 */
  Continue = 0,
  /** 현재 구역부터 새로 시작 */
  RestartSection = 1,
  /** 쪽마다 새로 시작 (각주 전용) */
  RestartPage = 2,
}

/** 배치 방법 */
export const enum FootnotePlacement {
  /** 각 단마다 따로 배열 / 문서의 마지막 */
  EachColumn = 0,
  /** 통단으로 배열 / 구역의 마지막 */
  BelowText = 1,
  /** 가장 오른쪽 단에 배열 */
  RightColumn = 2,
}

// ─── Interfaces ─────────────────────────────────────────

/** 각주 ('fn  ' 컨트롤) */
export interface Footnote {
  /** 각주 번호 */
  number: number;
  /** 문단 리스트 */
  paragraphs: Paragraph[];
}

/** 미주 ('en  ' 컨트롤) */
export interface Endnote {
  /** 미주 번호 */
  number: number;
  /** 문단 리스트 */
  paragraphs: Paragraph[];
}

/** 각주/미주 모양 (HWPTAG_FOOTNOTE_SHAPE) */
export interface FootnoteShape {
  /** 속성 비트 플래그 */
  attr: number;
  /** 번호 모양 */
  numberFormat: NumberFormat;
  /** 사용자 기호 */
  userChar: string;
  /** 앞 장식 문자 */
  prefixChar: string;
  /** 뒤 장식 문자 */
  suffixChar: string;
  /** 시작 번호 */
  startNumber: number;
  /** 구분선 길이 */
  separatorLength: HwpUnit16;
  /** 구분선 위 여백 */
  separatorMarginTop: HwpUnit16;
  /** 구분선 아래 여백 */
  separatorMarginBottom: HwpUnit16;
  /** 주석 사이 여백 */
  noteSpacing: HwpUnit16;
  /** 구분선 종류 */
  separatorLineType: number;
  /** 구분선 굵기 */
  separatorLineWidth: number;
  /** 구분선 색상 */
  separatorColor: ColorRef;
  /** 번호 매기기 방식 */
  numbering: FootnoteNumbering;
  /** 배치 방법 */
  placement: FootnotePlacement;
}
