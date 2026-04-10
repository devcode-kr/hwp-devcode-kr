/**
 * 그리기 개체 (Shape, Line, Rect, Ellipse, Arc, Polygon, Curve, Group, TextBox)
 */

import type { HwpUnit, HwpUnit16, Padding, Point } from './types';
import type { Fill, ShapeBorderLine } from './style';
import type { Paragraph } from './paragraph';
import type { VerticalAlign } from './table';
import type { Picture } from './image';

// ─── Enums ──────────────────────────────────────────────

/** 세로 위치 기준 */
export const enum VertRelTo {
  Paper = 0,
  Page = 1,
  Para = 2,
}

/** 세로 정렬 방식 */
export const enum VertAlign {
  Top = 0,
  Center = 1,
  Bottom = 2,
  Inside = 3,
  Outside = 4,
}

/** 가로 위치 기준 */
export const enum HorzRelTo {
  Paper = 0,
  Page = 1,
  Column = 2,
  Para = 3,
}

/** 가로 정렬 방식 */
export const enum HorzAlign {
  Left = 0,
  Center = 1,
  Right = 2,
  Inside = 3,
  Outside = 4,
}

/** 크기 기준 (너비/높이) */
export const enum SizeCriterion {
  /** 종이 기준 (퍼센트) */
  Paper = 0,
  /** 쪽 기준 (퍼센트) */
  Page = 1,
  /** 단 기준 (퍼센트, 너비 전용) */
  Column = 2,
  /** 문단 기준 (퍼센트, 너비 전용) */
  Para = 3,
  /** 절대값 (HWPUNIT) */
  Absolute = 4,
}

/** 텍스트 흐름 방식 */
export const enum TextWrap {
  Square = 0,
  Tight = 1,
  Through = 2,
  TopAndBottom = 3,
  BehindText = 4,
  InFrontOfText = 5,
}

/** 연결선 타입 (9종) */
export const enum LinkLineType {
  StraightNoArrow = 0,
  StraightOneWay = 1,
  StraightBoth = 2,
  StrokeNoArrow = 3,
  StrokeOneWay = 4,
  StrokeBoth = 5,
  ArcNoArrow = 6,
  ArcOneWay = 7,
  ArcBoth = 8,
}

/** 캡션 방향 */
export const enum CaptionDirection {
  Left = 0,
  Right = 1,
  Top = 2,
  Bottom = 3,
}

/** Left/Right 캡션의 세로 정렬 */
export const enum CaptionVertAlign {
  Top = 0,
  Center = 1,
  Bottom = 2,
}

// ─── Interfaces ─────────────────────────────────────────

/** 개체 공통 속성 (모든 개체에 공통) */
export interface CommonObjAttr {
  /** 컨트롤 ID */
  ctrlId: number;
  /** 속성 비트 플래그 */
  attr: number;
  /** 세로 오프셋 */
  verticalOffset: HwpUnit;
  /** 가로 오프셋 */
  horizontalOffset: HwpUnit;
  /** 폭 */
  width: HwpUnit;
  /** 높이 */
  height: HwpUnit;
  /** Z-order */
  zOrder: number;
  /** 바깥 여백 (좌, 우, 상, 하) */
  margin: Padding;
  /** 인스턴스 ID */
  instanceId: number;
  /** 쪽나눔 방지 (0=off, 1=on) */
  preventPageBreak: number;
  /** 글자처럼 취급 */
  treatAsChar: boolean;
  /** 세로 위치 기준 */
  vertRelTo: VertRelTo;
  /** 세로 정렬 방식 */
  vertAlign: VertAlign;
  /** 가로 위치 기준 */
  horzRelTo: HorzRelTo;
  /** 가로 정렬 방식 */
  horzAlign: HorzAlign;
  /** 텍스트 흐름 방식 */
  textWrap: TextWrap;
  /** 너비 기준 */
  widthCriterion: SizeCriterion;
  /** 높이 기준 */
  heightCriterion: SizeCriterion;
  /** 개체 설명문 */
  description: string;
}

/** 개체 요소 속성 (그리기 개체 공통) */
export interface ShapeComponentAttr {
  /** SHAPE_COMPONENT 내 ctrl_id */
  ctrlId: number;
  /** ctrl_id가 2번 기록되는지 여부 */
  isTwoCtrlId: boolean;
  /** 그룹 내 X 오프셋 */
  offsetX: number;
  /** 그룹 내 Y 오프셋 */
  offsetY: number;
  /** 그룹 횟수 */
  groupLevel: number;
  /** 로컬 파일 버전 */
  localFileVersion: number;
  /** 초기 폭 */
  originalWidth: number;
  /** 초기 높이 */
  originalHeight: number;
  /** 현재 폭 */
  currentWidth: number;
  /** 현재 높이 */
  currentHeight: number;
  /** 뒤집기 속성 원본 값 */
  flip: number;
  /** 수평 뒤집기 */
  horzFlip: boolean;
  /** 수직 뒤집기 */
  vertFlip: boolean;
  /** 회전각 */
  rotationAngle: HwpUnit16;
  /** 회전 중심 좌표 */
  rotationCenter: Point;
  /** 렌더링 변환: X 이동 */
  renderTx: number;
  /** 렌더링 변환: Y 이동 */
  renderTy: number;
  /** 렌더링 변환: X 스케일 */
  renderSx: number;
  /** 렌더링 변환: Y 스케일 */
  renderSy: number;
  /** 아핀 행렬 비대각 요소 b (회전/전단 성분) */
  renderB: number;
  /** 아핀 행렬 비대각 요소 c (회전/전단 성분) */
  renderC: number;
}

/** 그리기 개체 공통 속성 */
export interface DrawingObjAttr {
  /** 개체 요소 속성 */
  shapeAttr: ShapeComponentAttr;
  /** 테두리 선 정보 */
  borderLine: ShapeBorderLine;
  /** 채우기 정보 */
  fill: Fill;
  /** 그림자 종류 (0=없음, 1=왼쪽위, 2=오른쪽위, 3=왼쪽아래, 4=오른쪽아래, 5=뒤쪽등) */
  shadowType: number;
  /** 그림자 색상 */
  shadowColor: number;
  /** 그림자 가로 오프셋 */
  shadowOffsetX: number;
  /** 그림자 세로 오프셋 */
  shadowOffsetY: number;
  /** 인스턴스 ID */
  instId: number;
  /** 그림자 투명도 */
  shadowAlpha: number;
  /** 글상자 (텍스트가 있는 경우) */
  textBox: TextBox | undefined;
  /** 캡션 */
  caption: Caption | undefined;
}

/** 글상자 (그리기 개체 내 텍스트) */
export interface TextBox {
  /** LIST_HEADER list_attr */
  listAttr: number;
  /** 세로 정렬 */
  verticalAlign: VerticalAlign;
  /** 왼쪽 여백 */
  marginLeft: HwpUnit16;
  /** 오른쪽 여백 */
  marginRight: HwpUnit16;
  /** 위쪽 여백 */
  marginTop: HwpUnit16;
  /** 아래쪽 여백 */
  marginBottom: HwpUnit16;
  /** 텍스트 최대 폭 */
  maxWidth: HwpUnit;
  /** 문단 리스트 */
  paragraphs: Paragraph[];
}

/** 캡션 정보 */
export interface Caption {
  /** 방향 */
  direction: CaptionDirection;
  /** Left/Right 캡션의 세로 정렬 */
  vertAlign: CaptionVertAlign;
  /** 캡션 폭 (세로 방향일 때) */
  width: HwpUnit;
  /** 캡션-틀 간격 */
  spacing: HwpUnit16;
  /** 텍스트 최대 길이 */
  maxWidth: HwpUnit;
  /** 캡션 폭에 마진 포함 여부 */
  includeMargin: boolean;
  /** 문단 리스트 */
  paragraphs: Paragraph[];
}

/** 연결선 제어점 */
export interface ConnectorControlPoint {
  x: number;
  y: number;
  pointType: number;
}

/** 연결선 추가 데이터 */
export interface ConnectorData {
  /** 연결선 타입 */
  linkType: LinkLineType;
  /** 시작 연결 개체 instance_id */
  startSubjectId: number;
  /** 시작 연결점 인덱스 */
  startSubjectIndex: number;
  /** 끝 연결 개체 instance_id */
  endSubjectId: number;
  /** 끝 연결점 인덱스 */
  endSubjectIndex: number;
  /** 제어점 목록 (꺽인/곡선용) */
  controlPoints: ConnectorControlPoint[];
}

// ─── Shape Types ────────────────────────────────────────

/** 직선 개체 */
export interface LineShape {
  /** 공통 속성 */
  common: CommonObjAttr;
  /** 그리기 공통 속성 */
  drawing: DrawingObjAttr;
  /** 시작점 */
  start: Point;
  /** 끝점 */
  end: Point;
  /** 오른쪽/아래에서 시작했는지 여부 */
  startedRightOrBottom: boolean;
  /** 연결선 데이터 */
  connector: ConnectorData | undefined;
}

/** 사각형 개체 */
export interface RectangleShape {
  /** 공통 속성 */
  common: CommonObjAttr;
  /** 그리기 공통 속성 */
  drawing: DrawingObjAttr;
  /** 모서리 곡률 (%) */
  roundRate: number;
  /** 꼭짓점 X 좌표 */
  /** @length 4 */
  xCoords: number[];
  /** 꼭짓점 Y 좌표 */
  /** @length 4 */
  yCoords: number[];
}

/** 타원 개체 */
export interface EllipseShape {
  /** 공통 속성 */
  common: CommonObjAttr;
  /** 그리기 공통 속성 */
  drawing: DrawingObjAttr;
  /** 속성 플래그 */
  attr: number;
  /** 중심 좌표 */
  center: Point;
  /** 제1축 좌표 */
  axis1: Point;
  /** 제2축 좌표 */
  axis2: Point;
  /** 시작점1 */
  start1: Point;
  /** 끝점1 */
  end1: Point;
  /** 시작점2 (호일 때) */
  start2: Point;
  /** 끝점2 (호일 때) */
  end2: Point;
}

/** 호 개체 */
export interface ArcShape {
  /** 공통 속성 */
  common: CommonObjAttr;
  /** 그리기 공통 속성 */
  drawing: DrawingObjAttr;
  /** 호 타입 (0: Arc, 1: CircularSector, 2: Bow) */
  arcType: number;
  /** 타원 중심 */
  center: Point;
  /** 제1축 좌표 */
  axis1: Point;
  /** 제2축 좌표 */
  axis2: Point;
}

/** 다각형 개체 */
export interface PolygonShape {
  /** 공통 속성 */
  common: CommonObjAttr;
  /** 그리기 공통 속성 */
  drawing: DrawingObjAttr;
  /** 꼭짓점 좌표 목록 */
  points: Point[];
}

/** 곡선 개체 */
export interface CurveShape {
  /** 공통 속성 */
  common: CommonObjAttr;
  /** 그리기 공통 속성 */
  drawing: DrawingObjAttr;
  /** 제어점 좌표 목록 */
  points: Point[];
  /** 세그먼트 타입 목록 (0: line, 1: curve) */
  segmentTypes: number[];
}

/** 묶음 개체 */
export interface GroupShape {
  /** 공통 속성 */
  common: CommonObjAttr;
  /** 개체 요소 속성 */
  shapeAttr: ShapeComponentAttr;
  /** 하위 개체 목록 */
  children: ShapeObject[];
  /** 캡션 */
  caption: Caption | undefined;
}

// ─── Discriminated Union ────────────────────────────────

/** 그리기 개체 종류 (discriminated union) */
export type ShapeObject =
  | { kind: 'line'; data: LineShape }
  | { kind: 'rectangle'; data: RectangleShape }
  | { kind: 'ellipse'; data: EllipseShape }
  | { kind: 'arc'; data: ArcShape }
  | { kind: 'polygon'; data: PolygonShape }
  | { kind: 'curve'; data: CurveShape }
  | { kind: 'group'; data: GroupShape }
  | { kind: 'picture'; data: Picture };
