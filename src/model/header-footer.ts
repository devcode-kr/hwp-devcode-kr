/**
 * 머리말/꼬리말/바탕쪽 (Header, Footer, MasterPage)
 */

import type { Paragraph } from './paragraph';

// ─── Enums ──────────────────────────────────────────────

/** 머리말/꼬리말 적용 범위 */
export const enum HeaderFooterApply {
  /** 양쪽 (모든 페이지) */
  Both = 0,
  /** 짝수 쪽 */
  Even = 1,
  /** 홀수 쪽 */
  Odd = 2,
}

// ─── Interfaces ─────────────────────────────────────────

/** 머리말 ('head' 컨트롤) */
export interface Header {
  /** 적용 범위 */
  applyTo: HeaderFooterApply;
  /** 문단 리스트 */
  paragraphs: Paragraph[];
}

/** 꼬리말 ('foot' 컨트롤) */
export interface Footer {
  /** 적용 범위 */
  applyTo: HeaderFooterApply;
  /** 문단 리스트 */
  paragraphs: Paragraph[];
}

/** 바탕쪽 (Master Page) */
export interface MasterPage {
  /** 적용 범위 (양쪽/홀수/짝수) */
  applyTo: HeaderFooterApply;
  /** 확장 바탕쪽 여부 */
  isExtension: boolean;
  /** 겹치게 하기 */
  overlap: boolean;
  /** 확장 플래그 raw 값 */
  extFlags: number;
  /** 문단 리스트 */
  paragraphs: Paragraph[];
  /** 텍스트 영역 폭 (HWPUNIT) */
  textWidth: number;
  /** 텍스트 영역 높이 (HWPUNIT) */
  textHeight: number;
  /** 텍스트 참조 비트맵 */
  textRef: number;
  /** 번호 참조 비트맵 */
  numRef: number;
}
