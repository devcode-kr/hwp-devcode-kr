/**
 * BodyText 섹션 파싱
 *
 * BodyText/Section{N} 스트림의 레코드를 파싱하여 Section(문단 목록)으로 변환.
 * 레코드의 level 필드로 부모-자식 관계를 결정한다.
 */

import { ByteReader } from './byte-reader.js';
import { readAllRecords, type Record } from './record.js';
import {
  HWPTAG_PARA_HEADER,
  HWPTAG_PARA_TEXT,
  HWPTAG_PARA_CHAR_SHAPE,
  HWPTAG_PARA_LINE_SEG,
  HWPTAG_PARA_RANGE_TAG,
  HWPTAG_CTRL_HEADER,
  HWPTAG_PAGE_DEF,
  HWPTAG_FOOTNOTE_SHAPE,
  HWPTAG_PAGE_BORDER_FILL,
  CTRL_SECTION_DEF,
  CTRL_COLUMN_DEF,
  isFieldCtrlId,
} from './tags.js';
import { HwpParseError } from './errors.js';
import { parseControl } from './control.js';
import type {
  DocInfo,
  Section,
  SectionDef,
  Paragraph,
  CharShapeRef,
  LineSeg,
  RangeTag,
  FieldRange,
  PageDef,
  PageBorderFill,
  ColumnDef,
  Control,
} from '../model/index.js';
import {
  ColumnBreakType,
  ColumnType,
  ColumnDirection,
  BindingMethod,
} from '../model/index.js';
import type { FootnoteShape } from '../model/index.js';

/**
 * 섹션 레코드 데이터를 파싱하여 Section으로 변환
 */
export function parseBodyTextSection(
  data: Uint8Array,
  _docInfo: DocInfo,
): Section {
  const records = readAllRecords(data);

  const section: Section = {
    sectionDef: createDefaultSectionDef(),
    paragraphs: [],
  };

  let idx = 0;
  while (idx < records.length) {
    if (records[idx].tagId === HWPTAG_PARA_HEADER) {
      const baseLevel = records[idx].level;
      const start = idx;
      idx++;

      // 자식 레코드 수집 (level > base_level)
      while (idx < records.length && records[idx].level > baseLevel) {
        idx++;
      }

      const paraRecords = records.slice(start, idx);
      const paragraph = parseParagraph(paraRecords);

      // 구역 정의 추출
      for (const ctrl of paragraph.controls) {
        if (ctrl.kind === 'sectionDef') {
          section.sectionDef = ctrl.data;
        }
      }

      section.paragraphs.push(paragraph);
    } else {
      idx++;
    }
  }

  return section;
}

/**
 * 문단 레코드 그룹에서 Paragraph 구성
 *
 * records[0] = PARA_HEADER, records[1..] = 자식 레코드
 */
export function parseParagraph(records: Record[]): Paragraph {
  if (records.length === 0 || records[0].tagId !== HWPTAG_PARA_HEADER) {
    throw new HwpParseError('PARA_HEADER 레코드 없음');
  }

  const para = parseParaHeader(records[0].data);
  const baseLevel = records[0].level;

  let i = 1;
  while (i < records.length) {
    const record = records[i];

    // 직접 자식만 처리 (level == base_level + 1)
    if (record.level !== baseLevel + 1) {
      i++;
      continue;
    }

    switch (record.tagId) {
      case HWPTAG_PARA_TEXT: {
        const { text, charOffsets, fieldRanges, tabExtended } = parseParaText(
          record.data,
        );
        para.text = text;
        para.charOffsets = charOffsets;
        para.fieldRanges = fieldRanges;
        para.tabExtended = tabExtended;
        para.hasParaText = true;
        break;
      }
      case HWPTAG_PARA_CHAR_SHAPE:
        para.charShapes = parseParaCharShape(record.data);
        break;
      case HWPTAG_PARA_LINE_SEG:
        para.lineSegs = parseParaLineSeg(record.data);
        break;
      case HWPTAG_PARA_RANGE_TAG:
        para.rangeTags = parseParaRangeTag(record.data);
        break;
      case HWPTAG_CTRL_HEADER: {
        // 컨트롤의 자식 레코드 범위 수집
        const ctrlStart = i;
        i++;
        while (i < records.length && records[i].level > baseLevel + 1) {
          i++;
        }
        const ctrlRecords = records.slice(ctrlStart, i);
        const control = parseCtrlHeader(ctrlRecords);
        para.controls.push(control);
        continue; // i는 이미 전진됨
      }
      default:
        break;
    }

    i++;
  }

  return para;
}

/**
 * PARA_HEADER 바이너리 데이터 파싱
 */
function parseParaHeader(data: Uint8Array): Paragraph {
  const r = new ByteReader(data);

  const nCharsRaw = r.readU32();
  const charCount = nCharsRaw & 0x7fffffff;
  const charCountMsb = (nCharsRaw & 0x80000000) !== 0;
  const controlMask = r.readU32();
  const paraShapeId = r.readU16();
  const styleId = r.readU8();

  // 단 나누기 종류
  const breakVal = r.readU8();
  let columnType: ColumnBreakType;
  if (breakVal & 0x04) {
    columnType = ColumnBreakType.Page;
  } else if (breakVal & 0x08) {
    columnType = ColumnBreakType.Column;
  } else if (breakVal & 0x01) {
    columnType = ColumnBreakType.Section;
  } else if (breakVal & 0x02) {
    columnType = ColumnBreakType.MultiColumn;
  } else {
    columnType = ColumnBreakType.None;
  }

  return {
    charCount,
    controlMask,
    paraShapeId,
    styleId,
    columnType,
    text: '',
    charOffsets: [],
    charShapes: [],
    lineSegs: [],
    rangeTags: [],
    fieldRanges: [],
    controls: [],
    charCountMsb,
    hasParaText: false,
    tabExtended: [],
    numberingRestart: undefined,
  };
}

/**
 * PARA_TEXT 바이너리 데이터에서 텍스트 추출
 *
 * HWP의 텍스트는 UTF-16LE로 저장되며, 0x0000~0x001F 범위는 컨트롤 문자.
 */
function parseParaText(data: Uint8Array): {
  text: string;
  charOffsets: number[];
  fieldRanges: FieldRange[];
  tabExtended: number[][];
} {
  let text = '';
  const charOffsets: number[] = [];
  const fieldRanges: FieldRange[] = [];
  const tabExtended: number[][] = [];
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);

  let pos = 0;
  let ctrlIdx = 0;
  let charCount = 0;
  // 현재 열린 필드 범위 스택 (중첩 필드 지원)
  const fieldStack: { startCharIdx: number; controlIdx: number }[] = [];

  while (pos + 1 < data.length) {
    const codeUnitPos = (pos / 2) >>> 0;
    const ch = view.getUint16(pos, true);

    if (ch === 0) {
      pos += 2;
    } else if (ch === 0x0009) {
      // 탭: inline 컨트롤 (8 code unit = 16바이트)
      charOffsets.push(codeUnitPos);
      text += '\t';
      charCount++;
      // TAB 확장 데이터 보존
      const ext: number[] = [];
      for (let k = 0; k < 7; k++) {
        const bp = pos + 2 + k * 2;
        if (bp + 1 < data.length) {
          ext.push(view.getUint16(bp, true));
        } else {
          ext.push(0);
        }
      }
      tabExtended.push(ext);
      pos += 16;
    } else if (ch === 0x000a) {
      // 줄 끝
      charOffsets.push(codeUnitPos);
      text += '\n';
      charCount++;
      pos += 2;
    } else if (ch === 0x000d) {
      // 문단 끝
      break;
    } else if (isExtendedCtrlChar(ch)) {
      // 확장/인라인 컨트롤 문자: 8 code unit = 16바이트
      if (ch === 0x0003) {
        // FIELD_BEGIN
        fieldStack.push({ startCharIdx: charCount, controlIdx: ctrlIdx });
        ctrlIdx++;
      } else if (ch === 0x0004) {
        // FIELD_END
        const field = fieldStack.pop();
        if (field) {
          fieldRanges.push({
            startCharIdx: field.startCharIdx,
            endCharIdx: charCount,
            controlIdx: field.controlIdx,
          });
        }
      } else if (isExtendedOnlyCtrlChar(ch)) {
        ctrlIdx++;
      }
      // 자동번호 placeholder
      if (ch === 0x0012) {
        charOffsets.push(codeUnitPos);
        text += ' ';
        charCount++;
      }
      pos += 16;
    } else if (ch < 0x0020) {
      // 문자 컨트롤 (1 code unit = 2바이트)
      switch (ch) {
        case 0x0018:
          charOffsets.push(codeUnitPos);
          text += '\u00A0'; // 묶음 빈칸
          charCount++;
          break;
        case 0x0019:
          charOffsets.push(codeUnitPos);
          text += ' '; // 고정폭 빈칸
          charCount++;
          break;
        case 0x001e:
          charOffsets.push(codeUnitPos);
          text += '-'; // 하이픈
          charCount++;
          break;
        case 0x001f:
          charOffsets.push(codeUnitPos);
          text += '\u2007'; // 고정폭 빈칸 (FIGURE SPACE)
          charCount++;
          break;
      }
      pos += 2;
    } else {
      // 일반 문자 (서로게이트 페어 처리)
      if (ch >= 0xd800 && ch <= 0xdbff && pos + 3 < data.length) {
        const low = view.getUint16(pos + 2, true);
        if (low >= 0xdc00 && low <= 0xdfff) {
          const codePoint = 0x10000 + ((ch - 0xd800) << 10) + (low - 0xdc00);
          charOffsets.push(codeUnitPos);
          text += String.fromCodePoint(codePoint);
          charCount++;
          pos += 4;
          continue;
        }
      }
      charOffsets.push(codeUnitPos);
      text += String.fromCharCode(ch);
      charCount++;
      pos += 2;
    }
  }

  return { text, charOffsets, fieldRanges, tabExtended };
}

/**
 * extended 컨트롤 문자 여부 (CTRL_HEADER 레코드가 있는 컨트롤)
 * 1-3, 11-12, 14-18, 21-23
 */
function isExtendedOnlyCtrlChar(ch: number): boolean {
  return (
    (ch >= 1 && ch <= 3) ||
    (ch >= 11 && ch <= 12) ||
    (ch >= 14 && ch <= 18) ||
    (ch >= 21 && ch <= 23)
  );
}

/**
 * 16바이트 컨트롤 문자 여부 (8 code unit 차지)
 * inline: 4-8, extended: 1-3, 11-12, 14-23
 */
function isExtendedCtrlChar(ch: number): boolean {
  return (
    (ch >= 1 && ch <= 8) || (ch >= 11 && ch <= 12) || (ch >= 14 && ch <= 23)
  );
}

/**
 * PARA_CHAR_SHAPE 바이너리 데이터 파싱
 */
function parseParaCharShape(data: Uint8Array): CharShapeRef[] {
  const refs: CharShapeRef[] = [];
  const r = new ByteReader(data);

  while (r.remaining() >= 8) {
    const startPos = r.readU32();
    const charShapeId = r.readU32();
    refs.push({ startPos, charShapeId });
  }

  return refs;
}

/**
 * PARA_LINE_SEG 바이너리 데이터 파싱 (각 항목 36바이트)
 */
function parseParaLineSeg(data: Uint8Array): LineSeg[] {
  const segs: LineSeg[] = [];
  const r = new ByteReader(data);

  while (r.remaining() >= 36) {
    segs.push({
      textStart: r.readU32(),
      verticalPos: r.readI32(),
      lineHeight: r.readI32(),
      textHeight: r.readI32(),
      baselineDistance: r.readI32(),
      lineSpacing: r.readI32(),
      columnStart: r.readI32(),
      segmentWidth: r.readI32(),
      tag: r.readU32(),
    });
  }

  return segs;
}

/**
 * PARA_RANGE_TAG 바이너리 데이터 파싱 (각 항목 12바이트)
 */
function parseParaRangeTag(data: Uint8Array): RangeTag[] {
  const result: RangeTag[] = [];
  const r = new ByteReader(data);

  while (r.remaining() >= 12) {
    result.push({
      start: r.readU32(),
      end: r.readU32(),
      tag: r.readU32(),
    });
  }

  return result;
}

/**
 * 레코드 목록에서 문단 리스트 추출 (재귀 파싱용)
 *
 * TABLE 셀, 머리말/꼬리말, 각주/미주 등에서 문단 목록을 파싱할 때 사용.
 */
export function parseParagraphList(records: Record[]): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  let idx = 0;

  while (idx < records.length) {
    if (records[idx].tagId === HWPTAG_PARA_HEADER) {
      const baseLevel = records[idx].level;
      const start = idx;
      idx++;
      while (idx < records.length && records[idx].level > baseLevel) {
        idx++;
      }
      paragraphs.push(parseParagraph(records.slice(start, idx)));
    } else {
      idx++;
    }
  }

  return paragraphs;
}

/**
 * CTRL_HEADER 레코드 그룹 파싱
 *
 * records[0] = CTRL_HEADER, records[1..] = 자식 레코드
 * ctrl_id(처음 4바이트)로 컨트롤 종류를 식별한다.
 */
function parseCtrlHeader(records: Record[]): Control {
  if (records.length === 0 || records[0].tagId !== HWPTAG_CTRL_HEADER) {
    return { kind: 'unknown', data: { ctrlId: 0 } };
  }

  const data = records[0].data;
  if (data.length < 4) {
    return { kind: 'unknown', data: { ctrlId: 0 } };
  }

  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const ctrlId = view.getUint32(0, true);
  const ctrlData = data.slice(4);
  const childRecords = records.slice(1);

  if (ctrlId === CTRL_SECTION_DEF) {
    const sectionDef = parseSectionDef(ctrlData, childRecords);
    return { kind: 'sectionDef', data: sectionDef };
  }

  if (ctrlId === CTRL_COLUMN_DEF) {
    const columnDef = parseColumnDefCtrl(ctrlData);
    return { kind: 'columnDef', data: columnDef };
  }

  // 표, 도형, 그림, 머리말/꼬리말 등은 control.ts에서 처리
  return parseControl(ctrlId, ctrlData, childRecords);
}

// ============================================================
// 구역 정의 파싱 ('secd' 컨트롤)
// ============================================================

function parseSectionDef(
  ctrlData: Uint8Array,
  childRecords: Record[],
): SectionDef {
  const sd = createDefaultSectionDef();
  const r = new ByteReader(ctrlData);

  sd.flags = r.readU32();
  sd.columnSpacing = r.readI16();
  const _verticalAlign = r.readU16();
  const _horizontalAlign = r.readU16();
  sd.defaultTabSpacing = r.readU32();
  sd.outlineNumberingId = r.readU16();
  sd.pageNum = r.readU16();
  sd.pictureNum = r.readU16();
  sd.tableNum = r.readU16();
  sd.equationNum = r.readU16();

  // 숨기기 플래그
  sd.hideHeader = (sd.flags & 0x0100) !== 0;
  sd.hideFooter = (sd.flags & 0x0200) !== 0;
  sd.hideMasterPage = (sd.flags & 0x0400) !== 0;
  sd.hideBorder = (sd.flags & 0x0800) !== 0;
  sd.hideFill = (sd.flags & 0x1000) !== 0;
  sd.hideEmptyLine = (sd.flags & 0x00080000) !== 0;
  sd.pageNumType = (sd.flags >> 20) & 0x03;

  // 자식 레코드에서 PAGE_DEF, FOOTNOTE_SHAPE, PAGE_BORDER_FILL 파싱
  let footnoteCount = 0;
  let borderFillCount = 0;
  for (const record of childRecords) {
    switch (record.tagId) {
      case HWPTAG_PAGE_DEF:
        sd.pageDef = parsePageDef(record.data);
        break;
      case HWPTAG_FOOTNOTE_SHAPE: {
        const fs = parseFootnoteShapeRecord(record.data);
        if (footnoteCount === 0) {
          sd.footnoteShape = fs;
        } else {
          sd.endnoteShape = fs;
        }
        footnoteCount++;
        break;
      }
      case HWPTAG_PAGE_BORDER_FILL: {
        const pbf = parsePageBorderFillRecord(record.data);
        if (borderFillCount === 0) {
          sd.pageBorderFill = pbf;
        } else {
          sd.extraPageBorderFills.push(pbf);
        }
        borderFillCount++;
        break;
      }
      default:
        break;
    }
  }

  return sd;
}

function parsePageDef(data: Uint8Array): PageDef {
  const r = new ByteReader(data);

  const width = r.readU32();
  const height = r.readU32();
  const marginLeft = r.readU32();
  const marginRight = r.readU32();
  const marginTop = r.readU32();
  const marginBottom = r.readU32();
  const marginHeader = r.readU32();
  const marginFooter = r.readU32();
  const marginGutter = r.readU32();
  const attr = r.readU32();

  const landscape = (attr & 0x01) !== 0;
  let binding: BindingMethod;
  switch ((attr >> 1) & 0x03) {
    case 1:
      binding = BindingMethod.DuplexSided;
      break;
    case 2:
      binding = BindingMethod.TopFlip;
      break;
    default:
      binding = BindingMethod.SingleSided;
      break;
  }

  return {
    width,
    height,
    marginLeft,
    marginRight,
    marginTop,
    marginBottom,
    marginHeader,
    marginFooter,
    marginGutter,
    attr,
    landscape,
    binding,
  };
}

function parseFootnoteShapeRecord(data: Uint8Array): FootnoteShape {
  const r = new ByteReader(data);

  const attr = r.readU32();
  const numFmt = attr & 0xff;
  const numberFormat = numFmt <= 18 ? numFmt : 0;

  const numbering = (() => {
    switch ((attr >> 8) & 0x03) {
      case 1:
        return 1; // RestartSection
      case 2:
        return 2; // RestartPage
      default:
        return 0; // Continue
    }
  })();

  const placement = (() => {
    switch ((attr >> 8) & 0x03) {
      case 1:
        return 1; // BelowText
      case 2:
        return 2; // RightColumn
      default:
        return 0; // EachColumn
    }
  })();

  const userChar = String.fromCharCode(r.readU16());
  const prefixChar = String.fromCharCode(r.readU16());
  const suffixChar = String.fromCharCode(r.readU16());
  const startNumber = r.readU16();
  const separatorLength = r.readI16();
  const separatorMarginTop = r.readI16();
  const separatorMarginBottom = r.readI16();
  const noteSpacing = r.readI16();

  // 미문서화 2바이트
  if (r.remaining() >= 2) r.readU16();

  const separatorLineType = r.remaining() >= 1 ? r.readU8() : 0;
  const separatorLineWidth = r.remaining() >= 1 ? r.readU8() : 0;
  const separatorColor = r.remaining() >= 4 ? r.readColorRef() : 0;

  return {
    attr,
    numberFormat,
    userChar,
    prefixChar,
    suffixChar,
    startNumber,
    separatorLength,
    separatorMarginTop,
    separatorMarginBottom,
    noteSpacing,
    separatorLineType,
    separatorLineWidth,
    separatorColor,
    numbering,
    placement,
  };
}

function parsePageBorderFillRecord(data: Uint8Array): PageBorderFill {
  const r = new ByteReader(data);
  return {
    attr: r.readU32(),
    spacingLeft: r.readI16(),
    spacingRight: r.readI16(),
    spacingTop: r.readI16(),
    spacingBottom: r.readI16(),
    borderFillId: r.readU16(),
  };
}

/**
 * 단 정의 파싱 ('cold' 컨트롤)
 */
function parseColumnDefCtrl(ctrlData: Uint8Array): ColumnDef {
  const r = new ByteReader(ctrlData);
  const attr = r.readU16();

  let columnType: ColumnType;
  switch (attr & 0x03) {
    case 1:
      columnType = ColumnType.Distribute;
      break;
    case 2:
      columnType = ColumnType.Parallel;
      break;
    default:
      columnType = ColumnType.Normal;
      break;
  }

  const columnCount = (attr >> 2) & 0xff;
  const direction =
    ((attr >> 10) & 0x03) === 1
      ? ColumnDirection.RightToLeft
      : ColumnDirection.LeftToRight;
  const sameWidth = (attr & (1 << 12)) !== 0;

  const widths: number[] = [];
  const gaps: number[] = [];
  let spacing = 0;
  let proportionalWidths = false;

  if (!sameWidth && columnCount > 1) {
    const _attr2 = r.readU16();
    for (let i = 0; i < columnCount; i++) {
      widths.push(r.readI16());
      gaps.push(r.readI16());
    }
    proportionalWidths = true;
  } else {
    spacing = r.readI16();
    const _attr2 = r.readU16();
  }

  const separatorType = r.remaining() >= 1 ? r.readU8() : 0;
  const separatorWidth = r.remaining() >= 1 ? r.readU8() : 0;
  const separatorColor = r.remaining() >= 4 ? r.readColorRef() : 0;

  return {
    columnType,
    columnCount,
    direction,
    sameWidth,
    spacing,
    widths,
    gaps,
    proportionalWidths,
    separatorType,
    separatorWidth,
    separatorColor,
  };
}

// ============================================================
// 헬퍼
// ============================================================

function createDefaultSectionDef(): SectionDef {
  return {
    flags: 0,
    columnSpacing: 0,
    defaultTabSpacing: 0,
    pageNum: 0,
    pageNumType: 0,
    pictureNum: 0,
    tableNum: 0,
    equationNum: 0,
    pageDef: {
      width: 59528,
      height: 84188,
      marginLeft: 8504,
      marginRight: 8504,
      marginTop: 5669,
      marginBottom: 4252,
      marginHeader: 4252,
      marginFooter: 4252,
      marginGutter: 0,
      attr: 0,
      landscape: false,
      binding: BindingMethod.SingleSided,
    },
    footnoteShape: createDefaultFootnoteShape(),
    endnoteShape: createDefaultFootnoteShape(),
    pageBorderFill: { attr: 0, spacingLeft: 0, spacingRight: 0, spacingTop: 0, spacingBottom: 0, borderFillId: 0 },
    hideHeader: false,
    hideFooter: false,
    hideMasterPage: false,
    hideBorder: false,
    hideFill: false,
    hideEmptyLine: false,
    textDirection: 0,
    outlineNumberingId: 0,
    extraPageBorderFills: [],
    masterPages: [],
  };
}

function createDefaultFootnoteShape(): FootnoteShape {
  return {
    attr: 0,
    numberFormat: 0,
    userChar: '\0',
    prefixChar: '\0',
    suffixChar: '\0',
    startNumber: 1,
    separatorLength: 0,
    separatorMarginTop: 0,
    separatorMarginBottom: 0,
    noteSpacing: 0,
    separatorLineType: 0,
    separatorLineWidth: 0,
    separatorColor: 0,
    numbering: 0,
    placement: 0,
  };
}
