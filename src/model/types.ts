/**
 * HWP 기본 타입 정의
 *
 * HWP 내부 단위(HWPUNIT)는 1/7200인치이다.
 */

/** HWP 내부 단위 (1/7200 인치, 부호 없음) */
export type HwpUnit = number;

/** HWP 내부 단위 (1/7200 인치, 부호 있음) */
export type SHwpUnit = number;

/** HWP 16비트 내부 단위 (부호 있음) */
export type HwpUnit16 = number;

/** RGB 색상 값 (0x00BBGGRR 형식) */
export type ColorRef = number;

/** 2차원 좌표 */
export interface Point {
  x: number;
  y: number;
}

/** 직사각형 영역 */
export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** 4방향 여백 */
export interface Padding {
  left: HwpUnit16;
  right: HwpUnit16;
  top: HwpUnit16;
  bottom: HwpUnit16;
}
