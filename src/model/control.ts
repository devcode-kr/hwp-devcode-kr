/**
 * 인라인 컨트롤 (Control discriminated union 및 관련 타입)
 */

import type { Paragraph } from './paragraph';
import type { Table } from './table';
import type { CommonObjAttr, ShapeObject } from './shape';
import type { Picture } from './image';
import type { Header, Footer } from './header-footer';
import type { Footnote, Endnote } from './footnote';
import type { ColumnDef } from './page';
import type { SectionDef } from './document';

// ─── Enums ──────────────────────────────────────────────

/** 자동 번호 종류 */
export const enum AutoNumberType {
  Page = 0,
  Footnote = 1,
  Endnote = 2,
  Picture = 3,
  Table = 4,
  Equation = 5,
}

/** 필드 타입 */
export const enum FieldType {
  Unknown = 0,
  Date = 1,
  DocDate = 2,
  Path = 3,
  Bookmark = 4,
  MailMerge = 5,
  CrossRef = 6,
  Formula = 7,
  ClickHere = 8,
  Summary = 9,
  UserInfo = 10,
  Hyperlink = 11,
  Memo = 12,
  PrivateInfoSecurity = 13,
  TableOfContents = 14,
}

/** 양식 개체 타입 */
export const enum FormType {
  /** 명령 단추 */
  PushButton = 0,
  /** 선택 상자 */
  CheckBox = 1,
  /** 목록 상자 */
  ComboBox = 2,
  /** 라디오 단추 */
  RadioButton = 3,
  /** 입력 상자 */
  Edit = 4,
}

// ─── Control Data Types ─────────────────────────────────

/** 수식 ('eqed' 컨트롤) */
export interface Equation {
  /** 개체 공통 속성 (위치, 크기, 배치) */
  common: CommonObjAttr;
  /** 수식 스크립트 */
  script: string;
  /** 글자 크기 (HWPUNIT) */
  fontSize: number;
  /** 글자 색 (0x00BBGGRR) */
  color: number;
  /** 기준선 오프셋 */
  baseline: number;
  /** 수식 글꼴명 */
  fontName: string;
  /** 버전 정보 */
  versionInfo: string;
}

/** 자동 번호 ('atno' 컨트롤) */
export interface AutoNumber {
  /** 번호 종류 */
  numberType: AutoNumberType;
  /** 번호 형식 */
  format: number;
  /** 위 첨자 여부 */
  superscript: boolean;
  /** 할당된 번호 */
  assignedNumber: number;
  /** 스펙상 번호 */
  number: number;
  /** 사용자 기호 */
  userSymbol: string;
  /** 앞 장식 문자 */
  prefixChar: string;
  /** 뒤 장식 문자 */
  suffixChar: string;
}

/** 새 번호 지정 ('nwno' 컨트롤) */
export interface NewNumber {
  /** 번호 종류 */
  numberType: AutoNumberType;
  /** 새 번호 */
  number: number;
}

/** 쪽 번호 위치 ('pgnp' 컨트롤) */
export interface PageNumberPos {
  /** 번호 형식 */
  format: number;
  /** 위치 */
  position: number;
  /** 사용자 기호 */
  userSymbol: string;
  /** 앞 장식 문자 */
  prefixChar: string;
  /** 뒤 장식 문자 */
  suffixChar: string;
  /** 대시 문자 */
  dashChar: string;
}

/** 책갈피 ('bokm' 컨트롤) */
export interface Bookmark {
  /** 책갈피 이름 */
  name: string;
}

/** 하이퍼링크 ('%hlk' 필드) */
export interface Hyperlink {
  /** URL */
  url: string;
  /** 표시 텍스트 */
  text: string;
}

/** 덧말 ('tdut' 컨트롤) */
export interface Ruby {
  /** 덧말 텍스트 */
  rubyText: string;
  /** 정렬 방식 */
  alignment: number;
}

/** 글자 겹침 ('tcps' 컨트롤) */
export interface CharOverlap {
  /** 겹칠 글자 목록 (최대 9글자) */
  chars: string[];
  /** 테두리 타입 */
  borderType: number;
  /** 내부 글자 크기 (%) */
  innerCharSize: number;
  /** 펼침 */
  expansion: number;
  /** 글자 속성(charshape) ID 배열 */
  charShapeIds: number[];
}

/** 감추기 ('pghd' 컨트롤) */
export interface PageHide {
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
  /** 쪽 번호 감추기 */
  hidePageNum: boolean;
}

/** 숨은 설명 ('tcmt' 컨트롤) */
export interface HiddenComment {
  /** 문단 리스트 */
  paragraphs: Paragraph[];
}

/** 필드 컨트롤 */
export interface Field {
  /** 필드 타입 */
  fieldType: FieldType;
  /** 필드 이름/명령 */
  command: string;
  /** 속성 비트필드 */
  properties: number;
  /** 기타 속성 */
  extraProperties: number;
  /** 문서 내 고유 ID */
  fieldId: number;
  /** 원본 ctrl_id */
  ctrlId: number;
  /** CTRL_DATA에서 읽은 필드 이름 */
  ctrlDataName: string | undefined;
  /** 메모 인덱스 */
  memoIndex: number;
}

/** 양식 개체 ('form' 컨트롤) */
export interface FormObject {
  /** 양식 개체 타입 */
  formType: FormType;
  /** 개체 이름 */
  name: string;
  /** 캡션 (PushButton, CheckBox, RadioButton) */
  caption: string;
  /** 텍스트 내용 (ComboBox, Edit) */
  text: string;
  /** 너비 (HWPUNIT) */
  width: number;
  /** 높이 (HWPUNIT) */
  height: number;
  /** 글자 색 (0x00BBGGRR) */
  foreColor: number;
  /** 배경 색 (0x00BBGGRR) */
  backColor: number;
  /** 선택 상태 (CheckBox/RadioButton: 0=해제, 1=선택) */
  value: number;
  /** 활성화 여부 */
  enabled: boolean;
  /** 기타 속성 (원본 키-값 보존) */
  properties: Record<string, string>;
}

/** 알 수 없는 컨트롤 */
export interface UnknownControl {
  /** 컨트롤 ID */
  ctrlId: number;
}

// ─── Discriminated Union ────────────────────────────────

/** 문단 내 컨트롤 (discriminated union) */
export type Control =
  | { kind: 'sectionDef'; data: SectionDef }
  | { kind: 'columnDef'; data: ColumnDef }
  | { kind: 'table'; data: Table }
  | { kind: 'shape'; data: ShapeObject }
  | { kind: 'picture'; data: Picture }
  | { kind: 'header'; data: Header }
  | { kind: 'footer'; data: Footer }
  | { kind: 'footnote'; data: Footnote }
  | { kind: 'endnote'; data: Endnote }
  | { kind: 'autoNumber'; data: AutoNumber }
  | { kind: 'newNumber'; data: NewNumber }
  | { kind: 'pageNumberPos'; data: PageNumberPos }
  | { kind: 'bookmark'; data: Bookmark }
  | { kind: 'hyperlink'; data: Hyperlink }
  | { kind: 'ruby'; data: Ruby }
  | { kind: 'charOverlap'; data: CharOverlap }
  | { kind: 'pageHide'; data: PageHide }
  | { kind: 'hiddenComment'; data: HiddenComment }
  | { kind: 'equation'; data: Equation }
  | { kind: 'field'; data: Field }
  | { kind: 'form'; data: FormObject }
  | { kind: 'unknown'; data: UnknownControl };
