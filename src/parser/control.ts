/**
 * 컨트롤 파싱 (표, 도형, 그림, 머리말/꼬리말, 각주/미주)
 *
 * CTRL_HEADER의 ctrl_id로 컨트롤 종류를 식별하여 파싱한다.
 * 셀, 머리말/꼬리말 등의 내부 문단은 body_text::parseParagraphList로 재귀 처리.
 */

import { ByteReader } from './byte-reader.js';
import type { Record } from './record.js';
import {
  CTRL_TABLE,
  CTRL_GEN_SHAPE,
  CTRL_HEADER as CTRL_HEADER_ID,
  CTRL_FOOTER as CTRL_FOOTER_ID,
  CTRL_FOOTNOTE,
  CTRL_ENDNOTE,
  CTRL_HIDDEN_COMMENT,
  CTRL_AUTO_NUMBER,
  CTRL_NEW_NUMBER,
  CTRL_PAGE_NUM_POS,
  CTRL_PAGE_HIDE,
  CTRL_BOOKMARK,
  CTRL_TCPS,
  CTRL_EQUATION,
  CTRL_FORM,
  FIELD_CLICKHERE,
  FIELD_HYPERLINK,
  FIELD_BOOKMARK,
  FIELD_DATE,
  FIELD_DOCDATE,
  FIELD_PATH,
  FIELD_MAILMERGE,
  FIELD_CROSSREF,
  FIELD_FORMULA,
  FIELD_SUMMARY,
  FIELD_USERINFO,
  FIELD_MEMO,
  FIELD_PRIVATE_INFO,
  FIELD_TOC,
  HWPTAG_TABLE,
  HWPTAG_LIST_HEADER,
  HWPTAG_EQEDIT,
  HWPTAG_FORM_OBJECT,
  isFieldCtrlId,
} from './tags.js';
import { parseParagraphList } from './body-text.js';
import { parseGsoControl, parseCommonObjAttr } from './control/shape.js';
import type {
  Control,
  Table,
  Cell,
  Equation,
  AutoNumber,
  NewNumber,
  PageNumberPos,
  Bookmark,
  PageHide,
  HiddenComment,
  Field,
  CharOverlap,
  FormObject,
  Header,
  Footer,
  Footnote,
  Endnote,
  Paragraph,
  Caption,
} from '../model/index.js';
import {
  AutoNumberType,
  FieldType,
  FormType,
  HeaderFooterApply,
  TablePageBreak,
  VerticalAlign,
  CaptionDirection,
  CaptionVertAlign,
} from '../model/index.js';

/**
 * ctrl_id 기반으로 컨트롤 파싱
 */
export function parseControl(
  ctrlId: number,
  ctrlData: Uint8Array,
  childRecords: Record[],
): Control {
  if (ctrlId === CTRL_TABLE) return parseTableControl(ctrlData, childRecords);
  if (ctrlId === CTRL_GEN_SHAPE) return parseGsoControl(ctrlData, childRecords);
  if (ctrlId === CTRL_HEADER_ID) return parseHeaderControl(ctrlData, childRecords);
  if (ctrlId === CTRL_FOOTER_ID) return parseFooterControl(ctrlData, childRecords);
  if (ctrlId === CTRL_FOOTNOTE) return parseFootnoteControl(ctrlData, childRecords);
  if (ctrlId === CTRL_ENDNOTE) return parseEndnoteControl(ctrlData, childRecords);
  if (ctrlId === CTRL_HIDDEN_COMMENT) return parseHiddenCommentControl(childRecords);
  if (ctrlId === CTRL_AUTO_NUMBER) return parseAutoNumber(ctrlData);
  if (ctrlId === CTRL_NEW_NUMBER) return parseNewNumber(ctrlData);
  if (ctrlId === CTRL_PAGE_NUM_POS) return parsePageNumPos(ctrlData);
  if (ctrlId === CTRL_PAGE_HIDE) return parsePageHideCtrl(ctrlData);
  if (ctrlId === CTRL_BOOKMARK) return parseBookmark(ctrlData);
  if (ctrlId === CTRL_TCPS) return parseCharOverlapCtrl(ctrlData);
  if (ctrlId === CTRL_EQUATION) return parseEquationControl(ctrlData, childRecords);
  if (ctrlId === CTRL_FORM) return parseFormControl(ctrlData, childRecords);
  if (isFieldCtrlId(ctrlId)) return parseFieldControl(ctrlId, ctrlData);

  return { kind: 'unknown', data: { ctrlId } };
}

// ============================================================
// 필드 컨트롤 (%clk, %hlk 등)
// ============================================================

function ctrlIdToFieldType(ctrlId: number): FieldType {
  switch (ctrlId) {
    case FIELD_CLICKHERE: return FieldType.ClickHere;
    case FIELD_HYPERLINK: return FieldType.Hyperlink;
    case FIELD_BOOKMARK: return FieldType.Bookmark;
    case FIELD_DATE: return FieldType.Date;
    case FIELD_DOCDATE: return FieldType.DocDate;
    case FIELD_PATH: return FieldType.Path;
    case FIELD_MAILMERGE: return FieldType.MailMerge;
    case FIELD_CROSSREF: return FieldType.CrossRef;
    case FIELD_FORMULA: return FieldType.Formula;
    case FIELD_SUMMARY: return FieldType.Summary;
    case FIELD_USERINFO: return FieldType.UserInfo;
    case FIELD_MEMO: return FieldType.Memo;
    case FIELD_PRIVATE_INFO: return FieldType.PrivateInfoSecurity;
    case FIELD_TOC: return FieldType.TableOfContents;
    default: return FieldType.Unknown;
  }
}

function parseFieldControl(ctrlId: number, ctrlData: Uint8Array): Control {
  const fieldType = ctrlIdToFieldType(ctrlId);

  if (ctrlData.length < 7) {
    return {
      kind: 'field',
      data: {
        fieldType,
        command: '',
        properties: 0,
        extraProperties: 0,
        fieldId: 0,
        ctrlId,
        ctrlDataName: undefined,
        memoIndex: 0,
      },
    };
  }

  const reader = new ByteReader(ctrlData);
  const properties = reader.readU32();
  const extraProperties = reader.readU8();
  const commandLen = reader.readU16();

  let command = '';
  if (commandLen > 0 && reader.remaining() >= commandLen * 2) {
    command = reader.readUtf16String(commandLen);
  }

  const fieldId = reader.remaining() >= 4 ? reader.readU32() : 0;
  const memoIndex = reader.remaining() >= 4 ? reader.readU32() : 0;

  return {
    kind: 'field',
    data: {
      fieldType,
      command,
      properties,
      extraProperties,
      fieldId,
      ctrlId,
      ctrlDataName: undefined,
      memoIndex,
    },
  };
}

// ============================================================
// 표 ('tbl ')
// ============================================================

function parseTableControl(ctrlData: Uint8Array, childRecords: Record[]): Control {
  const common = parseCommonObjAttr(ctrlData);

  // HWPTAG_TABLE 레코드 위치 찾기
  const tableRecordIdx = childRecords.findIndex(r => r.tagId === HWPTAG_TABLE);

  // 캡션 파싱 (TABLE 이전의 LIST_HEADER)
  let caption: Caption | undefined;
  if (tableRecordIdx >= 0) {
    const captionStart = childRecords
      .slice(0, tableRecordIdx)
      .findIndex(r => r.tagId === HWPTAG_LIST_HEADER);
    if (captionStart >= 0) {
      const captionRecords = childRecords.slice(captionStart, tableRecordIdx);
      if (captionRecords.length > 0) {
        caption = parseCaptionRecords(captionRecords);
      }
    }
  }

  // TABLE + 셀 파싱
  let tableAttr = 0;
  let rowCount = 0;
  let colCount = 0;
  let cellSpacing = 0;
  let padding = { left: 0, right: 0, top: 0, bottom: 0 };
  let rowSizes: number[] = [];
  let borderFillId = 0;
  let pageBreak = TablePageBreak.None;
  let repeatHeader = false;
  const cells: Cell[] = [];

  let tableRecordSeen = false;
  let idx = 0;
  while (idx < childRecords.length) {
    if (childRecords[idx].tagId === HWPTAG_TABLE) {
      const r = new ByteReader(childRecords[idx].data);
      const attrVal = r.readU32();
      tableAttr = attrVal;
      switch (attrVal & 0x03) {
        case 1:
        case 3:
          pageBreak = TablePageBreak.CellBreak;
          break;
        case 2:
          pageBreak = TablePageBreak.RowBreak;
          break;
        default:
          pageBreak = TablePageBreak.None;
          break;
      }
      repeatHeader = (attrVal & 0x04) !== 0;
      rowCount = r.readU16();
      colCount = r.readU16();
      cellSpacing = r.readI16();
      padding = {
        left: r.readI16(),
        right: r.readI16(),
        top: r.readI16(),
        bottom: r.readI16(),
      };
      rowSizes = [];
      for (let i = 0; i < rowCount; i++) {
        if (r.remaining() >= 2) rowSizes.push(r.readI16());
      }
      borderFillId = r.remaining() >= 2 ? r.readU16() : 0;
      tableRecordSeen = true;
      idx++;
    } else if (childRecords[idx].tagId === HWPTAG_LIST_HEADER) {
      if (!tableRecordSeen) {
        // TABLE 이전의 LIST_HEADER는 캡션 (건너뛰기)
        const baseLevel = childRecords[idx].level;
        idx++;
        while (idx < childRecords.length) {
          if (childRecords[idx].level <= baseLevel) {
            if (
              childRecords[idx].tagId === HWPTAG_TABLE ||
              childRecords[idx].tagId === HWPTAG_LIST_HEADER
            ) break;
          }
          idx++;
        }
        continue;
      }

      // TABLE 이후의 LIST_HEADER는 셀
      const baseLevel = childRecords[idx].level;
      const start = idx;
      idx++;
      while (idx < childRecords.length) {
        if (childRecords[idx].level < baseLevel) break;
        if (childRecords[idx].level === baseLevel) {
          if (
            childRecords[idx].tagId === HWPTAG_LIST_HEADER ||
            childRecords[idx].tagId === HWPTAG_TABLE
          ) break;
        }
        idx++;
      }
      cells.push(parseCell(childRecords.slice(start, idx)));
    } else {
      idx++;
    }
  }

  // 바깥 여백
  let outerMarginLeft = 0;
  let outerMarginRight = 0;
  let outerMarginTop = 0;
  let outerMarginBottom = 0;
  if (ctrlData.length >= 32) {
    const view = new DataView(ctrlData.buffer, ctrlData.byteOffset, ctrlData.byteLength);
    outerMarginLeft = view.getInt16(24, true);
    outerMarginRight = view.getInt16(26, true);
    outerMarginTop = view.getInt16(28, true);
    outerMarginBottom = view.getInt16(30, true);
  }

  // cellGrid 구축
  const cellGrid: (number | undefined)[] = new Array(rowCount * colCount).fill(undefined);
  for (let ci = 0; ci < cells.length; ci++) {
    const cell = cells[ci];
    for (let dr = 0; dr < cell.rowSpan; dr++) {
      for (let dc = 0; dc < cell.colSpan; dc++) {
        const r = cell.row + dr;
        const c = cell.col + dc;
        if (r < rowCount && c < colCount) {
          cellGrid[r * colCount + c] = ci;
        }
      }
    }
  }

  const table: Table = {
    attr: tableAttr,
    rowCount,
    colCount,
    cellSpacing,
    padding,
    rowSizes,
    borderFillId,
    zones: [],
    cells,
    cellGrid,
    pageBreak,
    repeatHeader,
    caption,
    common,
    outerMarginLeft,
    outerMarginRight,
    outerMarginTop,
    outerMarginBottom,
  };

  return { kind: 'table', data: table };
}

/**
 * 표 셀 파싱 (LIST_HEADER + 내부 문단)
 */
function parseCell(records: Record[]): Cell {
  if (records.length === 0) {
    return createDefaultCell();
  }

  const data = records[0].data;
  const r = new ByteReader(data);

  // LIST_HEADER 공통 필드
  const _nParagraphs = r.readU16();
  const listAttr = r.readU32();
  const listHeaderWidthRef = r.readU16();

  const textDirection = ((listAttr >> 16) & 0x07);
  const vAlignVal = ((listAttr >> 21) & 0x03);
  let verticalAlign: VerticalAlign;
  switch (vAlignVal) {
    case 1: verticalAlign = VerticalAlign.Center; break;
    case 2: verticalAlign = VerticalAlign.Bottom; break;
    default: verticalAlign = VerticalAlign.Top; break;
  }
  const isHeader = (listHeaderWidthRef & 0x04) !== 0;
  const applyInnerMargin = ((listAttr >> 16) & 0x01) !== 0;

  // 셀 속성 (26바이트)
  const col = r.readU16();
  const row = r.readU16();
  const colSpan = r.readU16();
  const rowSpan = r.readU16();
  const width = r.readU32();
  const height = r.readU32();
  const cellPadding = {
    left: r.readI16(),
    right: r.readI16(),
    top: r.readI16(),
    bottom: r.readI16(),
  };
  const cellBorderFillId = r.readU16();

  // 셀 내부 문단 파싱
  const paragraphs = parseParagraphList(records.slice(1));

  return {
    col,
    row,
    colSpan,
    rowSpan,
    width,
    height,
    padding: cellPadding,
    borderFillId: cellBorderFillId,
    paragraphs,
    listHeaderWidthRef,
    textDirection,
    verticalAlign,
    applyInnerMargin,
    isHeader,
    fieldName: undefined,
  };
}

function createDefaultCell(): Cell {
  return {
    col: 0,
    row: 0,
    colSpan: 1,
    rowSpan: 1,
    width: 0,
    height: 0,
    padding: { left: 0, right: 0, top: 0, bottom: 0 },
    borderFillId: 0,
    paragraphs: [],
    listHeaderWidthRef: 0,
    textDirection: 0,
    verticalAlign: VerticalAlign.Top,
    applyInnerMargin: false,
    isHeader: false,
    fieldName: undefined,
  };
}

/**
 * 캡션 파싱
 */
export function parseCaptionRecords(records: Record[]): Caption {
  if (records.length === 0) {
    return createDefaultCaption();
  }

  const data = records[0].data;
  const r = new ByteReader(data);

  // LIST_HEADER 공통 필드
  const _nParagraphs = r.readU16();
  const listAttr = r.readU32();
  const _widthRef = r.readU16();

  // 캡션 데이터
  const captionAttr = r.readU32();
  let direction: CaptionDirection;
  switch (captionAttr & 0x03) {
    case 0: direction = CaptionDirection.Left; break;
    case 1: direction = CaptionDirection.Right; break;
    case 2: direction = CaptionDirection.Top; break;
    default: direction = CaptionDirection.Bottom; break;
  }
  const includeMargin = ((captionAttr >> 2) & 0x01) !== 0;
  let vertAlign: CaptionVertAlign;
  switch ((listAttr >> 21) & 0x03) {
    case 1: vertAlign = CaptionVertAlign.Center; break;
    case 2: vertAlign = CaptionVertAlign.Bottom; break;
    default: vertAlign = CaptionVertAlign.Top; break;
  }

  const captionWidth = r.readU32();
  const captionSpacing = r.readI16();
  const maxWidth = r.readU32();

  const paragraphs = parseParagraphList(records.slice(1));

  return {
    direction,
    vertAlign,
    width: captionWidth,
    spacing: captionSpacing,
    maxWidth,
    includeMargin,
    paragraphs,
  };
}

function createDefaultCaption(): Caption {
  return {
    direction: CaptionDirection.Bottom,
    vertAlign: CaptionVertAlign.Top,
    width: 0,
    spacing: 0,
    maxWidth: 0,
    includeMargin: false,
    paragraphs: [],
  };
}

// ============================================================
// 머리말/꼬리말 ('head'/'foot')
// ============================================================

function parseHeaderControl(ctrlData: Uint8Array, childRecords: Record[]): Control {
  let applyTo = HeaderFooterApply.Both;

  if (ctrlData.length >= 4) {
    const r = new ByteReader(ctrlData);
    const attr = r.readU32();
    switch (attr & 0x03) {
      case 1: applyTo = HeaderFooterApply.Even; break;
      case 2: applyTo = HeaderFooterApply.Odd; break;
      default: applyTo = HeaderFooterApply.Both; break;
    }
  }

  const paragraphs = findListHeaderParagraphs(childRecords);

  return { kind: 'header', data: { applyTo, paragraphs } };
}

function parseFooterControl(ctrlData: Uint8Array, childRecords: Record[]): Control {
  let applyTo = HeaderFooterApply.Both;

  if (ctrlData.length >= 4) {
    const r = new ByteReader(ctrlData);
    const attr = r.readU32();
    switch (attr & 0x03) {
      case 1: applyTo = HeaderFooterApply.Even; break;
      case 2: applyTo = HeaderFooterApply.Odd; break;
      default: applyTo = HeaderFooterApply.Both; break;
    }
  }

  const paragraphs = findListHeaderParagraphs(childRecords);

  return { kind: 'footer', data: { applyTo, paragraphs } };
}

// ============================================================
// 각주/미주 ('fn  '/'en  ')
// ============================================================

function parseFootnoteControl(ctrlData: Uint8Array, childRecords: Record[]): Control {
  let number = 0;
  if (ctrlData.length >= 2) {
    const r = new ByteReader(ctrlData);
    number = r.readU16();
  }
  const paragraphs = findListHeaderParagraphs(childRecords);
  return { kind: 'footnote', data: { number, paragraphs } };
}

function parseEndnoteControl(ctrlData: Uint8Array, childRecords: Record[]): Control {
  let number = 0;
  if (ctrlData.length >= 2) {
    const r = new ByteReader(ctrlData);
    number = r.readU16();
  }
  const paragraphs = findListHeaderParagraphs(childRecords);
  return { kind: 'endnote', data: { number, paragraphs } };
}

// ============================================================
// 숨은 설명 ('tcmt')
// ============================================================

function parseHiddenCommentControl(childRecords: Record[]): Control {
  const paragraphs = findListHeaderParagraphs(childRecords);
  return { kind: 'hiddenComment', data: { paragraphs } };
}

// ============================================================
// 단순 컨트롤
// ============================================================

function parseAutoNumber(ctrlData: Uint8Array): Control {
  const an: AutoNumber = {
    numberType: AutoNumberType.Page,
    format: 0,
    superscript: false,
    assignedNumber: 0,
    number: 0,
    userSymbol: '\0',
    prefixChar: '\0',
    suffixChar: '\0',
  };

  if (ctrlData.length >= 4) {
    const r = new ByteReader(ctrlData);
    const attr = r.readU32();
    const typeVal = attr & 0x0f;
    if (typeVal >= 0 && typeVal <= 5) an.numberType = typeVal as AutoNumberType;
    an.format = (attr >> 4) & 0xff;
    an.superscript = (attr & 0x1000) !== 0;
    an.number = r.remaining() >= 2 ? r.readU16() : 0;
    an.userSymbol = String.fromCharCode(r.remaining() >= 2 ? r.readU16() : 0);
    an.prefixChar = String.fromCharCode(r.remaining() >= 2 ? r.readU16() : 0);
    an.suffixChar = String.fromCharCode(r.remaining() >= 2 ? r.readU16() : 0);
  }

  return { kind: 'autoNumber', data: an };
}

function parseNewNumber(ctrlData: Uint8Array): Control {
  const nn: NewNumber = {
    numberType: AutoNumberType.Page,
    number: 0,
  };

  if (ctrlData.length >= 6) {
    const r = new ByteReader(ctrlData);
    const attr = r.readU32();
    const typeVal = attr & 0x0f;
    if (typeVal >= 0 && typeVal <= 5) nn.numberType = typeVal as AutoNumberType;
    nn.number = r.readU16();
  }

  return { kind: 'newNumber', data: nn };
}

function parsePageNumPos(ctrlData: Uint8Array): Control {
  const pnp: PageNumberPos = {
    format: 0,
    position: 0,
    userSymbol: '\0',
    prefixChar: '\0',
    suffixChar: '\0',
    dashChar: '\0',
  };

  if (ctrlData.length >= 4) {
    const r = new ByteReader(ctrlData);
    const attr = r.readU32();
    pnp.format = attr & 0xff;
    pnp.position = (attr >> 8) & 0x0f;
    pnp.userSymbol = String.fromCharCode(r.remaining() >= 2 ? r.readU16() : 0);
    pnp.prefixChar = String.fromCharCode(r.remaining() >= 2 ? r.readU16() : 0);
    pnp.suffixChar = String.fromCharCode(r.remaining() >= 2 ? r.readU16() : 0);
    pnp.dashChar = String.fromCharCode(r.remaining() >= 2 ? r.readU16() : 0);
  }

  return { kind: 'pageNumberPos', data: pnp };
}

function parsePageHideCtrl(ctrlData: Uint8Array): Control {
  const ph: PageHide = {
    hideHeader: false,
    hideFooter: false,
    hideMasterPage: false,
    hideBorder: false,
    hideFill: false,
    hidePageNum: false,
  };

  if (ctrlData.length >= 4) {
    const r = new ByteReader(ctrlData);
    const attr = r.readU32();
    ph.hideHeader = (attr & 0x01) !== 0;
    ph.hideFooter = (attr & 0x02) !== 0;
    ph.hideMasterPage = (attr & 0x04) !== 0;
    ph.hideBorder = (attr & 0x08) !== 0;
    ph.hideFill = (attr & 0x10) !== 0;
    ph.hidePageNum = (attr & 0x20) !== 0;
  }

  return { kind: 'pageHide', data: ph };
}

function parseBookmark(ctrlData: Uint8Array): Control {
  let name = '';
  if (ctrlData.length >= 2) {
    const r = new ByteReader(ctrlData);
    name = r.readHwpString();
  }
  return { kind: 'bookmark', data: { name } };
}

function parseCharOverlapCtrl(ctrlData: Uint8Array): Control {
  const co: CharOverlap = {
    chars: [],
    borderType: 0,
    innerCharSize: 0,
    expansion: 0,
    charShapeIds: [],
  };

  if (ctrlData.length < 2) {
    return { kind: 'charOverlap', data: co };
  }

  const r = new ByteReader(ctrlData);
  const charLen = r.readU16();
  const wchars: number[] = [];
  for (let i = 0; i < charLen; i++) {
    if (r.remaining() >= 2) wchars.push(r.readU16());
  }
  // UTF-16 디코딩
  let i = 0;
  while (i < wchars.length) {
    const w = wchars[i];
    if (w >= 0xd800 && w <= 0xdbff && i + 1 < wchars.length) {
      const lo = wchars[i + 1];
      if (lo >= 0xdc00 && lo <= 0xdfff) {
        const codePoint = 0x10000 + ((w - 0xd800) << 10) + (lo - 0xdc00);
        co.chars.push(String.fromCodePoint(codePoint));
        i += 2;
        continue;
      }
    }
    co.chars.push(String.fromCharCode(w));
    i++;
  }

  co.borderType = r.remaining() >= 1 ? r.readU8() : 0;
  co.innerCharSize = r.remaining() >= 1 ? r.readI8() : 0;
  co.expansion = r.remaining() >= 1 ? r.readU8() : 0;

  const csCount = r.remaining() >= 1 ? r.readU8() : 0;
  for (let j = 0; j < csCount; j++) {
    if (r.remaining() >= 4) co.charShapeIds.push(r.readU32());
  }

  return { kind: 'charOverlap', data: co };
}

// ============================================================
// 수식 ('eqed')
// ============================================================

function parseEquationControl(ctrlData: Uint8Array, childRecords: Record[]): Control {
  const common = parseCommonObjAttr(ctrlData);

  const equation: Equation = {
    common,
    script: '',
    fontSize: 1000,
    color: 0,
    baseline: 0,
    fontName: '',
    versionInfo: '',
  };

  // HWPTAG_EQEDIT 자식 레코드 탐색
  const eqRec = childRecords.find(r => r.tagId === HWPTAG_EQEDIT);
  if (eqRec) {
    const r = new ByteReader(eqRec.data);
    const _attr = r.readU32();
    if (r.remaining() >= 2) equation.script = r.readHwpString();
    if (r.remaining() >= 4) equation.fontSize = r.readU32();
    if (r.remaining() >= 4) equation.color = r.readU32();
    if (r.remaining() >= 2) equation.baseline = r.readI16();
    if (r.remaining() >= 2) equation.versionInfo = r.readHwpString();
    if (r.remaining() >= 2) equation.fontName = r.readHwpString();
  }

  return { kind: 'equation', data: equation };
}

// ============================================================
// 양식 개체 (form)
// ============================================================

function parseFormControl(ctrlData: Uint8Array, childRecords: Record[]): Control {
  const form: FormObject = {
    formType: FormType.PushButton,
    name: '',
    caption: '',
    text: '',
    width: 0,
    height: 0,
    foreColor: 0,
    backColor: 0,
    value: 0,
    enabled: true,
    properties: {},
  };

  if (ctrlData.length >= 20) {
    const r = new ByteReader(ctrlData);
    r.readU32(); // attr
    r.readI32(); // y_offset
    r.readI32(); // x_offset
    form.width = r.readU32();
    form.height = r.readU32();
  }

  // HWPTAG_FORM_OBJECT 자식 레코드 파싱
  const formRec = childRecords.find(r => r.tagId === HWPTAG_FORM_OBJECT);
  if (formRec && formRec.data.length >= 14) {
    const typeId = new TextDecoder('ascii').decode(formRec.data.slice(0, 4));
    switch (typeId) {
      case 'tbp+': form.formType = FormType.PushButton; break;
      case 'tbc+': form.formType = FormType.CheckBox; break;
      case 'boc+': form.formType = FormType.ComboBox; break;
      case 'tbr+': form.formType = FormType.RadioButton; break;
      case 'tde+': form.formType = FormType.Edit; break;
    }
  }

  return { kind: 'form', data: form };
}

// ============================================================
// 헬퍼 함수
// ============================================================

/**
 * LIST_HEADER 이후의 문단 목록을 추출
 */
function findListHeaderParagraphs(childRecords: Record[]): Paragraph[] {
  for (let idx = 0; idx < childRecords.length; idx++) {
    if (childRecords[idx].tagId === HWPTAG_LIST_HEADER) {
      return parseParagraphList(childRecords.slice(idx + 1));
    }
  }
  return [];
}
