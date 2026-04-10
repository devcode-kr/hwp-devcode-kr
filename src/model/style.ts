/**
 * 스타일 정보 (Font, CharShape, ParaShape, BorderFill, Fill, TabDef, Numbering, Style)
 */

import type { ColorRef, HwpUnit, HwpUnit16 } from './types';

// ─── Enums ──────────────────────────────────────────────

/** 밑줄 종류 */
export const enum UnderlineType {
  None = 0,
  Bottom = 1,
  Top = 2,
}

/** 문단 머리 모양 종류 (attr1 bit 23~24) */
export const enum HeadType {
  /** 없음 */
  None = 0,
  /** 개요 */
  Outline = 1,
  /** 번호 */
  Number = 2,
  /** 글머리표 */
  Bullet = 3,
}

/** 텍스트 정렬 방식 */
export const enum Alignment {
  Justify = 0,
  Left = 1,
  Right = 2,
  Center = 3,
  Distribute = 4,
  Split = 5,
}

/** 줄 간격 종류 */
export const enum LineSpacingType {
  Percent = 0,
  Fixed = 1,
  SpaceOnly = 2,
  Minimum = 3,
}

/** 테두리선 종류 (HWP 스펙 표 27) */
export const enum BorderLineType {
  /** 선 없음 */
  None = 0,
  /** 실선 */
  Solid = 1,
  /** 파선 */
  Dash = 2,
  /** 점선 */
  Dot = 3,
  /** 일점 쇄선 */
  DashDot = 4,
  /** 이점 쇄선 */
  DashDotDot = 5,
  /** 긴 파선 */
  LongDash = 6,
  /** 원형 파선 */
  Circle = 7,
  /** 이중선 */
  Double = 8,
  /** 가는선-굵은선 이중선 */
  ThinThickDouble = 9,
  /** 굵은선-가는선 이중선 */
  ThickThinDouble = 10,
  /** 가는선-굵은선-가는선 삼중선 */
  ThinThickThinTriple = 11,
  /** 물결선 */
  Wave = 12,
  /** 이중 물결선 */
  DoubleWave = 13,
  /** 3D */
  Thick3D = 14,
  /** 3D 반전 */
  Thick3DReverse = 15,
  /** 3D 가는선 */
  Thin3D = 16,
  /** 3D 가는선 반전 */
  Thin3DReverse = 17,
}

/** 채우기 종류 */
export const enum FillType {
  None = 0,
  Solid = 1,
  Image = 2,
  Gradient = 3,
}

/** 이미지 채우기 유형 */
export const enum ImageFillMode {
  TileAll = 0,
  TileHorzTop = 1,
  TileHorzBottom = 2,
  TileVertLeft = 3,
  TileVertRight = 4,
  FitToSize = 5,
  Center = 6,
  CenterTop = 7,
  CenterBottom = 8,
  LeftCenter = 9,
  LeftTop = 10,
  LeftBottom = 11,
  RightCenter = 12,
  RightTop = 13,
  RightBottom = 14,
  None = 15,
}

// ─── Interfaces ─────────────────────────────────────────

/** 글꼴 정보 (HWPTAG_FACE_NAME) */
export interface Font {
  /** 글꼴 이름 */
  name: string;
  /** 대체 글꼴 유형 (0: 알 수 없음, 1: TTF, 2: HFT) */
  altType: number;
  /** 대체 글꼴 이름 */
  altName: string | undefined;
  /** 기본 글꼴 이름 */
  defaultName: string | undefined;
}

/** 글자 모양 (HWPTAG_CHAR_SHAPE) */
export interface CharShape {
  /** 언어별 글꼴 ID 참조값 (한글, 영어, 한자, 일어, 기타, 기호, 사용자) */
  /** @length 7 */
  fontIds: number[];
  /** 언어별 장평 (50%~200%) */
  /** @length 7 */
  ratios: number[];
  /** 언어별 자간 (-50%~50%) */
  /** @length 7 */
  spacings: number[];
  /** 언어별 상대 크기 (10%~250%) */
  /** @length 7 */
  relativeSizes: number[];
  /** 언어별 글자 위치 (-100%~100%) */
  /** @length 7 */
  charOffsets: number[];
  /** 기준 크기 (HWPUNIT, 0pt~4096pt) */
  baseSize: number;
  /** 속성 비트 플래그 */
  attr: number;
  /** 기울임 여부 */
  italic: boolean;
  /** 진하게 여부 */
  bold: boolean;
  /** 밑줄 종류 */
  underlineType: UnderlineType;
  /** 외곽선 종류 */
  outlineType: number;
  /** 그림자 종류 */
  shadowType: number;
  /** 그림자 X 방향 오프셋 (-100~100%) */
  shadowOffsetX: number;
  /** 그림자 Y 방향 오프셋 (-100~100%) */
  shadowOffsetY: number;
  /** 글자 색 */
  textColor: ColorRef;
  /** 밑줄 색 */
  underlineColor: ColorRef;
  /** 음영 색 */
  shadeColor: ColorRef;
  /** 그림자 색 */
  shadowColor: ColorRef;
  /** 글자 테두리/배경 ID (5.0.2.1 이상) */
  borderFillId: number;
  /** 취소선 색 */
  strikeColor: ColorRef;
  /** 취소선 여부 */
  strikethrough: boolean;
  /** 아래 첨자 */
  subscript: boolean;
  /** 위 첨자 */
  superscript: boolean;
  /** 양각 여부 */
  emboss: boolean;
  /** 음각 여부 */
  engrave: boolean;
  /** 강조점 종류 (0=없음, 1=● 2=○ 3=ˇ 4=˜ 5=･ 6=:) */
  emphasisDot: number;
  /** 밑줄 모양 (표 27 선 종류) */
  underlineShape: number;
  /** 취소선 모양 (표 27 선 종류) */
  strikeShape: number;
  /** 커닝 여부 */
  kerning: boolean;
}

/** 문단 모양 (HWPTAG_PARA_SHAPE) */
export interface ParaShape {
  /** 속성1 비트 플래그 */
  attr1: number;
  /** 왼쪽 여백 */
  marginLeft: number;
  /** 오른쪽 여백 */
  marginRight: number;
  /** 들여쓰기/내어쓰기 */
  indent: number;
  /** 문단 간격 위 */
  spacingBefore: number;
  /** 문단 간격 아래 */
  spacingAfter: number;
  /** 줄 간격 */
  lineSpacing: number;
  /** 정렬 방식 */
  alignment: Alignment;
  /** 줄 간격 종류 */
  lineSpacingType: LineSpacingType;
  /** 탭 정의 ID 참조 */
  tabDefId: number;
  /** 번호/글머리표 ID 참조 */
  numberingId: number;
  /** 테두리/배경 ID 참조 */
  borderFillId: number;
  /** 문단 테두리 간격 (좌, 우, 상, 하) */
  /** @length 4 */
  borderSpacing: number[];
  /** 속성2 (5.0.1.7 이상) */
  attr2: number;
  /** 속성3 - 줄 간격 종류 확장 (5.0.2.5 이상) */
  attr3: number;
  /** 줄 간격 (5.0.2.5 이상, 이전 lineSpacing 대체) */
  lineSpacingV2: number;
  /** 문단 머리 모양 종류 (attr1 bit 23~24) */
  headType: HeadType;
  /** 문단 수준 (0~6 → 1~7수준, attr1 bit 25~27) */
  paraLevel: number;
}

/** 문단 번호 정의 (HWPTAG_NUMBERING) */
export interface Numbering {
  /** 수준별(1~7) 문단 머리 정보 */
  /** @length 7 */
  heads: NumberingHead[];
  /** 수준별 번호 형식 문자열 */
  /** @length 7 */
  levelFormats: string[];
  /** 시작 번호 */
  startNumber: number;
  /** 수준별 시작 번호 */
  /** @length 7 */
  levelStartNumbers: number[];
}

/** 문단 머리 정보 (표 41) */
export interface NumberingHead {
  /** 속성 (정렬, 너비 따름, 자동 내어쓰기 등) */
  attr: number;
  /** 너비 보정값 */
  widthAdjust: number;
  /** 본문과의 거리 */
  textDistance: number;
  /** 글자 모양 아이디 참조 */
  charShapeId: number;
  /** 번호 형식 코드 (표 43, attr bit 5~8에서 추출) */
  numberFormat: number;
}

/** 글머리표 정의 (HWPTAG_BULLET, 표 44) */
export interface Bullet {
  /** 속성 (정렬, 너비 따름, 자동 내어쓰기 등) */
  attr: number;
  /** 너비 보정값 */
  widthAdjust: number;
  /** 본문과의 거리 */
  textDistance: number;
  /** 글머리표 문자 (●, ■, ▶ 등) */
  bulletChar: string;
  /** 이미지 글머리표 여부 (0=문자, ID=이미지) */
  imageBullet: number;
  /** 이미지 글머리 데이터 (대비, 밝기, 효과, ID) */
  /** @length 4 */
  imageData: number[];
  /** 체크 글머리표 문자 */
  checkBulletChar: string;
}

/** 탭 정의 (HWPTAG_TAB_DEF) */
export interface TabDef {
  /** 속성 비트 플래그 */
  attr: number;
  /** 탭 항목 리스트 */
  tabs: TabItem[];
  /** 왼쪽 끝 자동 탭 유무 */
  autoTabLeft: boolean;
  /** 오른쪽 끝 자동 탭 유무 */
  autoTabRight: boolean;
}

/** 탭 항목 */
export interface TabItem {
  /** 탭 위치 */
  position: HwpUnit;
  /** 탭 종류 (0: 왼쪽, 1: 오른쪽, 2: 가운데, 3: 소수점) */
  tabType: number;
  /** 채움 종류 */
  fillType: number;
}

/** 스타일 (HWPTAG_STYLE) */
export interface Style {
  /** 한글 스타일 이름 */
  localName: string;
  /** 영문 스타일 이름 */
  englishName: string;
  /** 스타일 종류 (0: 문단, 1: 글자) */
  styleType: number;
  /** 다음 스타일 ID */
  nextStyleId: number;
  /** 문단 모양 ID 참조 */
  paraShapeId: number;
  /** 글자 모양 ID 참조 */
  charShapeId: number;
}

/** 테두리/배경 (HWPTAG_BORDER_FILL) */
export interface BorderFill {
  /** 속성 비트 플래그 */
  attr: number;
  /** 4방향 테두리선 (좌, 우, 상, 하) */
  /** @length 4 */
  borders: BorderLine[];
  /** 대각선 */
  diagonal: DiagonalLine;
  /** 채우기 정보 */
  fill: Fill;
}

/** 테두리선 정보 */
export interface BorderLine {
  /** 선 종류 */
  lineType: BorderLineType;
  /** 선 굵기 인덱스 */
  width: number;
  /** 선 색상 */
  color: ColorRef;
}

/** 대각선 정보 */
export interface DiagonalLine {
  /** 대각선 종류 (0: Slash, 1: BackSlash, 2: Crooked) */
  diagonalType: number;
  /** 대각선 굵기 */
  width: number;
  /** 대각선 색상 */
  color: ColorRef;
}

/** 채우기 정보 */
export interface Fill {
  /** 채우기 종류 */
  fillType: FillType;
  /** 단색 채우기 */
  solid: SolidFill | undefined;
  /** 그러데이션 채우기 */
  gradient: GradientFill | undefined;
  /** 이미지 채우기 */
  image: ImageFill | undefined;
  /** 채우기 불투명도 (0=완전투명/미설정, 255=불투명) */
  alpha: number;
}

/** 단색 채우기 */
export interface SolidFill {
  /** 배경색 */
  backgroundColor: ColorRef;
  /** 무늬색 */
  patternColor: ColorRef;
  /** 무늬 종류 */
  patternType: number;
}

/** 그러데이션 채우기 */
export interface GradientFill {
  /** 유형 (1: 줄무늬, 2: 원형, 3: 원뿔형, 4: 사각형) */
  gradientType: number;
  /** 기울임 (시작 각) */
  angle: number;
  /** 가로 중심 */
  centerX: number;
  /** 세로 중심 */
  centerY: number;
  /** 번짐 정도 (0~100) */
  blur: number;
  /** 색상 목록 */
  colors: ColorRef[];
  /** 색상 위치 목록 */
  positions: number[];
}

/** 이미지 채우기 */
export interface ImageFill {
  /** 채우기 유형 */
  fillMode: ImageFillMode;
  /** 밝기 */
  brightness: number;
  /** 명암 */
  contrast: number;
  /** 그림 효과 */
  effect: number;
  /** BinData ID 참조 */
  binDataId: number;
}

/** 테두리 선 정보 (그리기 개체용) */
export interface ShapeBorderLine {
  /** 선 색상 */
  color: ColorRef;
  /** 선 굵기 (HWPUNIT, INT32) */
  width: number;
  /** 속성 비트 플래그 */
  attr: number;
  /** 아웃라인 스타일 (0: normal, 1: outer, 2: inner) */
  outlineStyle: number;
}
