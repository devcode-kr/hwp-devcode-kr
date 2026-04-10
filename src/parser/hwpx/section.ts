/**
 * section*.xml 파싱 — HWPX 섹션 본문을 Section 모델로 변환
 *
 * 섹션 XML의 문단(<hp:p>), 텍스트 런(<hp:run>), 표(<hp:tbl>),
 * 이미지(<hp:pic>) 등을 기존 Document 모델로 변환한다.
 */

import {
  parseXml,
  localName,
  findChild,
  findChildren,
  getAttr,
  getAttrInt,
  getAttrFloat,
  getAttrBool,
  parseColorStr,
  parseBorderWidth,
} from './utils.js';
import type { XmlElement } from './utils.js';
import type {
  Section,
  SectionDef,
  PageDef,
  ColumnDef,
  FootnoteShape,
  Paragraph,
  CharShapeRef,
  LineSeg,
  Control,
  Table,
  Cell,
  TableZone,
  CommonObjAttr,
  ShapeComponentAttr,
  DrawingObjAttr,
  TextBox,
  Caption,
  ShapeObject,
  Picture,
  CropInfo,
  ImageAttr,
  Equation,
  AutoNumber,
  NewNumber,
  PageNumberPos,
  Bookmark,
  PageHide,
  HiddenComment,
  Field,
  Ruby,
  CharOverlap,
  Header,
  Footer,
  Footnote,
  Endnote,
  Fill,
  SolidFill,
  ShapeBorderLine,
  Padding,
} from '../../model/index.js';
import {
  ColumnBreakType,
  ColumnType,
  ColumnDirection,
  TablePageBreak,
  VerticalAlign,
  VertRelTo,
  VertAlign,
  HorzRelTo,
  HorzAlign,
  TextWrap,
  CaptionDirection,
  AutoNumberType,
  FieldType,
  HeaderFooterApply,
  ImageEffect,
  FillType,
  ImageFillMode,
  FootnoteNumbering,
  FootnotePlacement,
  NumberFormat,
} from '../../model/index.js';

// ─── Defaults ───────────────────────────────────────────

function defaultPadding(): Padding {
  return { left: 0, right: 0, top: 0, bottom: 0 };
}

function defaultCommon(): CommonObjAttr {
  return {
    ctrlId: 0,
    attr: 0,
    verticalOffset: 0,
    horizontalOffset: 0,
    width: 0,
    height: 0,
    zOrder: 0,
    margin: defaultPadding(),
    instanceId: 0,
    preventPageBreak: 0,
    treatAsChar: false,
    vertRelTo: VertRelTo.Para,
    vertAlign: VertAlign.Top,
    horzRelTo: HorzRelTo.Para,
    horzAlign: HorzAlign.Left,
    textWrap: TextWrap.Square,
    widthCriterion: 4, // Absolute
    heightCriterion: 4,
    description: '',
  };
}

function defaultShapeAttr(): ShapeComponentAttr {
  return {
    ctrlId: 0,
    isTwoCtrlId: false,
    offsetX: 0,
    offsetY: 0,
    groupLevel: 0,
    localFileVersion: 0,
    originalWidth: 0,
    originalHeight: 0,
    currentWidth: 0,
    currentHeight: 0,
    flip: 0,
    horzFlip: false,
    vertFlip: false,
    rotationAngle: 0,
    rotationCenter: { x: 0, y: 0 },
    renderTx: 0,
    renderTy: 0,
    renderSx: 1,
    renderSy: 1,
    renderB: 0,
    renderC: 0,
  };
}

function defaultDrawing(): DrawingObjAttr {
  return {
    shapeAttr: defaultShapeAttr(),
    borderLine: { color: 0, width: 0, attr: 0, outlineStyle: 0 },
    fill: { fillType: FillType.None, alpha: 255, solid: undefined, gradient: undefined, image: undefined },
    shadowType: 0,
    shadowColor: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    instId: 0,
    shadowAlpha: 0,
    textBox: undefined,
    caption: undefined,
  };
}

function defaultFootnoteShape(): FootnoteShape {
  return {
    attr: 0,
    numberFormat: NumberFormat.Digit,
    userChar: '',
    prefixChar: '',
    suffixChar: '',
    startNumber: 1,
    separatorLength: 0,
    separatorMarginTop: 0,
    separatorMarginBottom: 0,
    noteSpacing: 0,
    separatorLineType: 0,
    separatorLineWidth: 0,
    separatorColor: 0,
    numbering: FootnoteNumbering.Continue,
    placement: FootnotePlacement.EachColumn,
  };
}

function defaultSectionDef(): SectionDef {
  return {
    flags: 0,
    columnSpacing: 0,
    defaultTabSpacing: 8000,
    pageNum: 0,
    pageNumType: 0,
    pictureNum: 0,
    tableNum: 0,
    equationNum: 0,
    pageDef: defaultPageDef(),
    footnoteShape: defaultFootnoteShape(),
    endnoteShape: defaultFootnoteShape(),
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

function defaultPageDef(): PageDef {
  return {
    width: 59528,
    height: 84188,
    marginLeft: 8504,
    marginRight: 8504,
    marginTop: 5668,
    marginBottom: 4252,
    marginHeader: 4252,
    marginFooter: 4252,
    marginGutter: 0,
    attr: 0,
    landscape: false,
    binding: 0,
  };
}

function defaultParagraph(): Paragraph {
  return {
    charCount: 0,
    controlMask: 0,
    paraShapeId: 0,
    styleId: 0,
    columnType: ColumnBreakType.None,
    text: '',
    charOffsets: [],
    charShapes: [],
    lineSegs: [],
    rangeTags: [],
    fieldRanges: [],
    controls: [],
    charCountMsb: false,
    hasParaText: false,
    tabExtended: [],
    numberingRestart: undefined,
  };
}

// ─── Main Parser ────────────────────────────────────────

/**
 * section*.xml을 파싱하여 Section 모델로 변환한다.
 */
export function parseHwpxSection(xml: string): Section {
  const root = parseXml(xml);
  const section: Section = {
    sectionDef: defaultSectionDef(),
    paragraphs: [],
  };

  // 최상위 <hp:p> 요소들을 파싱
  for (const child of root.children) {
    if (localName(child.tag) === 'p') {
      const { paragraph, sectionDef } = parseParagraph(child);
      if (sectionDef) {
        section.sectionDef = sectionDef;
      }
      section.paragraphs.push(paragraph);
    }
  }

  return section;
}

// ─── SectionDef / PageDef ───────────────────────────────

function parseSecPr(el: XmlElement): { secDef: SectionDef; colDef: ColumnDef | undefined } {
  const sd = defaultSectionDef();
  let colDef: ColumnDef | undefined;

  // secPr 자체 속성
  const textDir = getAttr(el, 'textDirection');
  if (textDir === 'VERTICAL') sd.textDirection = 1;
  const tabStop = getAttrInt(el, 'tabStop');
  if (tabStop !== undefined) sd.defaultTabSpacing = tabStop;

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'pagePr':
        parsePagePr(child, sd.pageDef);
        break;
      case 'margin':
        parsePageMargin(child, sd.pageDef);
        break;
      case 'colPr':
        colDef = parseColPr(child);
        break;
      case 'startNum':
        parseStartNum(child, sd);
        break;
      case 'visibility':
        parseVisibility(child, sd);
        break;
    }
  }

  return { secDef: sd, colDef };
}

function parsePagePr(el: XmlElement, page: PageDef): void {
  const w = getAttrInt(el, 'width');
  const h = getAttrInt(el, 'height');
  if (w !== undefined) page.width = w;
  if (h !== undefined) page.height = h;
  // HWPX에서는 landscape 플래그를 false로 유지
  // HWPX의 width/height는 이미 실제 용지 방향대로 저장되어 있음
}

function parsePageMargin(el: XmlElement, page: PageDef): void {
  const left = getAttrInt(el, 'left');
  const right = getAttrInt(el, 'right');
  const top = getAttrInt(el, 'top');
  const bottom = getAttrInt(el, 'bottom');
  const header = getAttrInt(el, 'header');
  const footer = getAttrInt(el, 'footer');
  const gutter = getAttrInt(el, 'gutter');
  if (left !== undefined) page.marginLeft = left;
  if (right !== undefined) page.marginRight = right;
  if (top !== undefined) page.marginTop = top;
  if (bottom !== undefined) page.marginBottom = bottom;
  if (header !== undefined) page.marginHeader = header;
  if (footer !== undefined) page.marginFooter = footer;
  if (gutter !== undefined) page.marginGutter = gutter;
}

function parseStartNum(el: XmlElement, sd: SectionDef): void {
  const page = getAttrInt(el, 'page');
  const pic = getAttrInt(el, 'pic');
  const tbl = getAttrInt(el, 'tbl');
  const equation = getAttrInt(el, 'equation');
  if (page !== undefined) sd.pageNum = page;
  if (pic !== undefined) sd.pictureNum = pic;
  if (tbl !== undefined) sd.tableNum = tbl;
  if (equation !== undefined) sd.equationNum = equation;
}

function parseVisibility(el: XmlElement, sd: SectionDef): void {
  sd.hideHeader = getAttr(el, 'hideFirstHeader') === '1';
  sd.hideFooter = getAttr(el, 'hideFirstFooter') === '1';
  sd.hideMasterPage = getAttr(el, 'hideFirstMasterPage') === '1';
  sd.hideBorder = getAttr(el, 'border') === 'HIDE_ALL';
  sd.hideFill = getAttr(el, 'fill') === 'HIDE_ALL';
  sd.hideEmptyLine = getAttr(el, 'hideFirstEmptyLine') === '1';
}

function parseColPr(el: XmlElement): ColumnDef {
  const typeStr = getAttr(el, 'type');
  const layoutStr = getAttr(el, 'layout');
  return {
    columnType: typeStr === 'BalancedNewspaper' ? ColumnType.Distribute :
                typeStr === 'Parallel' ? ColumnType.Parallel : ColumnType.Normal,
    direction: layoutStr === 'RIGHT' ? ColumnDirection.RightToLeft : ColumnDirection.LeftToRight,
    columnCount: getAttrInt(el, 'colCount') ?? 1,
    sameWidth: (getAttrInt(el, 'sameSz') ?? 1) !== 0,
    spacing: getAttrInt(el, 'sameGap') ?? 0,
    widths: [],
    gaps: [],
    proportionalWidths: false,
    separatorType: 0,
    separatorWidth: 0,
    separatorColor: 0,
  };
}

// ─── Paragraph ──────────────────────────────────────────

function parseParagraph(el: XmlElement): { paragraph: Paragraph; sectionDef: SectionDef | undefined } {
  const para = defaultParagraph();
  let secDef: SectionDef | undefined;

  // 문단 속성
  para.paraShapeId = getAttrInt(el, 'paraPrIDRef') ?? 0;
  para.styleId = getAttrInt(el, 'styleIDRef') ?? 0;
  if (getAttrInt(el, 'columnBreak') === 1) {
    para.columnType = ColumnBreakType.Column;
  }
  if (getAttrInt(el, 'pageBreak') === 1) {
    para.columnType = ColumnBreakType.Page;
  }

  const textParts: string[] = [];
  let currentCharShapeId = 0;
  const charShapeChanges: Array<{ utf16Pos: number; charShapeId: number }> = [];

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'run': {
        // 런 시작: charPrIDRef
        const csId = getAttrInt(child, 'charPrIDRef');
        if (csId !== undefined) currentCharShapeId = csId;
        // 글자모양 변경 기록
        const utf16Pos = calcUtf16LenFromParts(textParts);
        charShapeChanges.push({ utf16Pos, charShapeId: currentCharShapeId });
        // 런 내 자식 처리
        parseRunChildren(child, textParts, para);
        break;
      }
      case 'tbl': {
        const table = parseTable(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'table', data: table });
        break;
      }
      case 'pic': {
        const pic = parsePicture(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'picture', data: pic });
        break;
      }
      case 'secPr': {
        const { secDef: sd, colDef } = parseSecPr(child);
        secDef = sd;
        if (colDef) {
          para.controls.push({ kind: 'columnDef', data: colDef });
        }
        break;
      }
      case 'linesegarray':
        for (const lsChild of child.children) {
          if (localName(lsChild.tag) === 'lineseg') {
            para.lineSegs.push(parseLineSegElement(lsChild));
          }
        }
        break;
      case 'lineseg':
        para.lineSegs.push(parseLineSegElement(child));
        break;
      case 'rect':
      case 'ellipse':
      case 'line':
      case 'arc':
      case 'polygon':
      case 'curve': {
        const shape = parseShapeObject(tag, child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'shape', data: shape });
        break;
      }
      case 'container': {
        const group = parseContainer(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'shape', data: group });
        break;
      }
      case 'ctrl':
        parseCtrl(child, para.controls, textParts);
        break;
      case 'compose': {
        const co = parseCompose(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'charOverlap', data: co });
        break;
      }
      case 'dutmal': {
        const ruby = parseDutmal(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'ruby', data: ruby });
        break;
      }
      case 'equation': {
        const eq = parseEquationElement(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'equation', data: eq });
        break;
      }
      case 'lineBreak':
      case 'softHyphen':
      case 'columnBreak':
        textParts.push('\n');
        break;
      case 'tab': {
        textParts.push('\t');
        const ext: number[] = [0, 0, 0, 0, 0, 0, 0];
        ext[0] = getAttrInt(child, 'width') ?? 0;
        ext[1] = getAttrInt(child, 'leader') ?? 0;
        ext[2] = getAttrInt(child, 'type') ?? 0;
        para.tabExtended.push(ext);
        break;
      }
    }
  }

  // 텍스트 조립
  para.text = textParts.filter(s => s !== '\u0002').join('');

  // char_offsets 생성
  let utf16Pos = 0;
  const ctrlOffset = para.controls.length * 8;
  para.charOffsets = Array.from(para.text).map(c => {
    const pos = utf16Pos + ctrlOffset;
    const code = c.codePointAt(0) ?? 0;
    utf16Pos += (c === '\t') ? 8 : (code > 0xFFFF ? 2 : 1);
    return pos;
  });

  // char_count
  let textUtf16Len = 0;
  for (const c of para.text) {
    const code = c.codePointAt(0) ?? 0;
    textUtf16Len += (c === '\t') ? 8 : (code > 0xFFFF ? 2 : 1);
  }
  para.charCount = textUtf16Len + ctrlOffset + 1;
  para.hasParaText = para.text.length > 0 || para.controls.length > 0;

  // char_shapes 변환
  const ctrlOffsetForShapes = para.controls.length * 8;
  para.charShapes = charShapeChanges.map(c => ({
    startPos: c.utf16Pos + ctrlOffsetForShapes,
    charShapeId: c.charShapeId,
  }));

  // 기본 line_seg
  if (para.lineSegs.length === 0) {
    para.lineSegs.push({
      textStart: 0,
      verticalPos: 0,
      lineHeight: 0,
      textHeight: 0,
      baselineDistance: 0,
      lineSpacing: 0,
      columnStart: 0,
      segmentWidth: 0,
      tag: 0x00060000,
    });
  }

  return { paragraph: para, sectionDef: secDef };
}

/** 런 내부의 자식 요소 (t, tbl, pic 등) 처리 */
function parseRunChildren(runEl: XmlElement, textParts: string[], para: Paragraph): void {
  for (const child of runEl.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 't':
        parseTextElement(child, textParts, para);
        break;
      case 'tbl': {
        const table = parseTable(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'table', data: table });
        break;
      }
      case 'pic': {
        const pic = parsePicture(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'picture', data: pic });
        break;
      }
      case 'rect':
      case 'ellipse':
      case 'line':
      case 'arc':
      case 'polygon':
      case 'curve': {
        const shape = parseShapeObject(tag, child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'shape', data: shape });
        break;
      }
      case 'container': {
        const group = parseContainer(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'shape', data: group });
        break;
      }
      case 'ctrl':
        parseCtrl(child, para.controls, textParts);
        break;
      case 'compose': {
        const co = parseCompose(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'charOverlap', data: co });
        break;
      }
      case 'dutmal': {
        const ruby = parseDutmal(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'ruby', data: ruby });
        break;
      }
      case 'equation': {
        const eq = parseEquationElement(child);
        textParts.push('\u0002');
        para.controls.push({ kind: 'equation', data: eq });
        break;
      }
      case 'lineBreak':
      case 'softHyphen':
      case 'columnBreak':
        textParts.push('\n');
        break;
      case 'tab': {
        textParts.push('\t');
        const ext: number[] = [0, 0, 0, 0, 0, 0, 0];
        ext[0] = getAttrInt(child, 'width') ?? 0;
        ext[1] = getAttrInt(child, 'leader') ?? 0;
        ext[2] = getAttrInt(child, 'type') ?? 0;
        para.tabExtended.push(ext);
        break;
      }
    }
  }
}

/** <hp:t> 텍스트 요소를 파싱 */
function parseTextElement(el: XmlElement, textParts: string[], para: Paragraph): void {
  // 직접 텍스트
  if (el.text) {
    textParts.push(el.text);
  }
  // 자식 요소 (lineBreak, tab, nbSpace, fwSpace)
  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'lineBreak':
      case 'columnBreak':
        textParts.push('\n');
        break;
      case 'tab': {
        textParts.push('\t');
        const ext: number[] = [0, 0, 0, 0, 0, 0, 0];
        ext[0] = getAttrInt(child, 'width') ?? 0;
        ext[1] = getAttrInt(child, 'leader') ?? 0;
        ext[2] = getAttrInt(child, 'type') ?? 0;
        para.tabExtended.push(ext);
        break;
      }
      case 'nbSpace':
        textParts.push('\u00A0');
        break;
      case 'fwSpace':
        textParts.push('\u2007');
        break;
      default:
        // 혼합 콘텐츠의 텍스트 노드
        if (child.text) {
          textParts.push(child.text);
        }
        break;
    }
  }
}

// ─── LineSeg ────────────────────────────────────────────

function parseLineSegElement(el: XmlElement): LineSeg {
  return {
    textStart: getAttrInt(el, 'textpos') ?? 0,
    verticalPos: getAttrInt(el, 'vertpos') ?? 0,
    lineHeight: getAttrInt(el, 'vertsize') ?? 0,
    textHeight: getAttrInt(el, 'textheight') ?? 0,
    baselineDistance: getAttrInt(el, 'baseline') ?? 0,
    lineSpacing: getAttrInt(el, 'spacing') ?? 0,
    columnStart: getAttrInt(el, 'horzpos') ?? 0,
    segmentWidth: getAttrInt(el, 'horzsize') ?? 0,
    tag: getAttrInt(el, 'flags') ?? 0,
  };
}

// ─── Table ──────────────────────────────────────────────

function parseTable(el: XmlElement): Table {
  const common = defaultCommon();
  const table: Table = {
    attr: 0,
    rowCount: getAttrInt(el, 'rowCnt') ?? 0,
    colCount: getAttrInt(el, 'colCnt') ?? 0,
    cellSpacing: getAttrInt(el, 'cellSpacing') ?? 0,
    padding: defaultPadding(),
    rowSizes: [],
    borderFillId: getAttrInt(el, 'borderFillIDRef') ?? 0,
    zones: [],
    cells: [],
    cellGrid: [],
    pageBreak: parseTablePageBreak(getAttr(el, 'pageBreak')),
    repeatHeader: getAttr(el, 'repeatHeader') === '1',
    caption: undefined,
    common,
    outerMarginLeft: 0,
    outerMarginRight: 0,
    outerMarginTop: 0,
    outerMarginBottom: 0,
  };

  // textWrap
  common.textWrap = parseTextWrap(getAttr(el, 'textWrap'));

  let currentRow = 0;

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'tr': {
        for (const tcEl of child.children) {
          if (localName(tcEl.tag) === 'tc') {
            table.cells.push(parseTableCell(tcEl, currentRow));
          }
        }
        currentRow++;
        break;
      }
      case 'sz':
        common.width = getAttrInt(child, 'width') ?? 0;
        common.height = getAttrInt(child, 'height') ?? 0;
        break;
      case 'pos':
        parseObjPos(child, common);
        break;
      case 'outMargin':
        table.outerMarginLeft = getAttrInt(child, 'left') ?? 0;
        table.outerMarginRight = getAttrInt(child, 'right') ?? 0;
        table.outerMarginTop = getAttrInt(child, 'top') ?? 0;
        table.outerMarginBottom = getAttrInt(child, 'bottom') ?? 0;
        break;
      case 'inMargin':
        table.padding.left = getAttrInt(child, 'left') ?? 0;
        table.padding.right = getAttrInt(child, 'right') ?? 0;
        table.padding.top = getAttrInt(child, 'top') ?? 0;
        table.padding.bottom = getAttrInt(child, 'bottom') ?? 0;
        break;
      case 'cellzone': {
        const zone: TableZone = {
          startCol: getAttrInt(child, 'startColAddr') ?? 0,
          startRow: getAttrInt(child, 'startRowAddr') ?? 0,
          endCol: getAttrInt(child, 'endColAddr') ?? 0,
          endRow: getAttrInt(child, 'endRowAddr') ?? 0,
          borderFillId: getAttrInt(child, 'borderFillIDRef') ?? 0,
        };
        table.zones.push(zone);
        break;
      }
      case 'caption':
        table.caption = parseCaption(child);
        break;
    }
  }

  // row_sizes 설정
  for (let r = 0; r < table.rowCount; r++) {
    const maxH = table.cells
      .filter(c => c.row === r && c.rowSpan === 1)
      .reduce((max, c) => Math.max(max, c.height), 0);
    table.rowSizes.push(maxH);
  }

  // cellGrid 재구축
  rebuildCellGrid(table);

  return table;
}

function rebuildCellGrid(table: Table): void {
  const grid: (number | undefined)[] = new Array(table.rowCount * table.colCount).fill(undefined);
  for (let ci = 0; ci < table.cells.length; ci++) {
    const cell = table.cells[ci];
    for (let r = cell.row; r < cell.row + cell.rowSpan && r < table.rowCount; r++) {
      for (let c = cell.col; c < cell.col + cell.colSpan && c < table.colCount; c++) {
        grid[r * table.colCount + c] = ci;
      }
    }
  }
  table.cellGrid = grid;
}

function parseTablePageBreak(s: string | undefined): TablePageBreak {
  switch (s) {
    case 'CELL':
    case 'CELL_BREAK':
      return TablePageBreak.CellBreak;
    case 'ROW':
    case 'ROW_BREAK':
      return TablePageBreak.RowBreak;
    default:
      return TablePageBreak.None;
  }
}

function parseTableCell(el: XmlElement, currentRow: number): Cell {
  const cell: Cell = {
    col: 0,
    row: currentRow,
    colSpan: 1,
    rowSpan: 1,
    width: 0,
    height: 0,
    padding: defaultPadding(),
    borderFillId: getAttrInt(el, 'borderFillIDRef') ?? 0,
    paragraphs: [],
    listHeaderWidthRef: 0,
    textDirection: 0,
    verticalAlign: VerticalAlign.Top,
    applyInnerMargin: false,
    isHeader: getAttr(el, 'header') === '1',
    fieldName: undefined,
  };

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'cellAddr':
        cell.col = getAttrInt(child, 'colAddr') ?? cell.col;
        cell.row = getAttrInt(child, 'rowAddr') ?? cell.row;
        break;
      case 'cellSpan':
        cell.colSpan = Math.max(1, getAttrInt(child, 'colSpan') ?? 1);
        cell.rowSpan = Math.max(1, getAttrInt(child, 'rowSpan') ?? 1);
        break;
      case 'cellSz':
        cell.width = getAttrInt(child, 'width') ?? 0;
        cell.height = getAttrInt(child, 'height') ?? 0;
        break;
      case 'cellMargin':
        cell.padding.left = getAttrInt(child, 'left') ?? 0;
        cell.padding.right = getAttrInt(child, 'right') ?? 0;
        cell.padding.top = getAttrInt(child, 'top') ?? 0;
        cell.padding.bottom = getAttrInt(child, 'bottom') ?? 0;
        break;
      case 'tcPr':
      case 'cellPr':
        cell.borderFillId = getAttrInt(child, 'borderFillIDRef') ?? cell.borderFillId;
        if (getAttr(child, 'textDirection') === 'VERTICAL') cell.textDirection = 1;
        cell.verticalAlign = parseVerticalAlign(getAttr(child, 'vAlign'));
        break;
      case 'subList':
        cell.verticalAlign = parseVerticalAlign(getAttr(child, 'vertAlign'));
        // subList 내 문단은 p 요소 탐색
        for (const pEl of child.children) {
          if (localName(pEl.tag) === 'p') {
            const { paragraph } = parseParagraph(pEl);
            cell.paragraphs.push(paragraph);
          }
        }
        break;
      case 'p': {
        const { paragraph } = parseParagraph(child);
        cell.paragraphs.push(paragraph);
        break;
      }
    }
  }

  if (cell.paragraphs.length === 0) {
    cell.paragraphs.push(defaultParagraph());
  }

  return cell;
}

function parseVerticalAlign(s: string | undefined): VerticalAlign {
  switch (s) {
    case 'CENTER': return VerticalAlign.Center;
    case 'BOTTOM': return VerticalAlign.Bottom;
    default: return VerticalAlign.Top;
  }
}

// ─── Caption ────────────────────────────────────────────

function parseCaption(el: XmlElement): Caption {
  const caption: Caption = {
    direction: parseCaptionDirection(getAttr(el, 'side')),
    vertAlign: 0,
    width: getAttrInt(el, 'width') ?? 0,
    spacing: getAttrInt(el, 'gap') ?? 0,
    maxWidth: getAttrInt(el, 'lastWidth') ?? 0,
    includeMargin: getAttr(el, 'fullSz') === '1',
    paragraphs: [],
  };

  for (const child of el.children) {
    if (localName(child.tag) === 'p') {
      const { paragraph } = parseParagraph(child);
      caption.paragraphs.push(paragraph);
    }
    if (localName(child.tag) === 'subList') {
      for (const pEl of child.children) {
        if (localName(pEl.tag) === 'p') {
          const { paragraph } = parseParagraph(pEl);
          caption.paragraphs.push(paragraph);
        }
      }
    }
  }

  return caption;
}

function parseCaptionDirection(s: string | undefined): CaptionDirection {
  switch (s) {
    case 'LEFT': return CaptionDirection.Left;
    case 'RIGHT': return CaptionDirection.Right;
    case 'TOP': return CaptionDirection.Top;
    case 'BOTTOM': return CaptionDirection.Bottom;
    default: return CaptionDirection.Bottom;
  }
}

// ─── Picture ────────────────────────────────────────────

function parsePicture(el: XmlElement): Picture {
  const common = defaultCommon();
  const shapeAttr = defaultShapeAttr();
  const crop: CropInfo = { left: 0, top: 0, right: 0, bottom: 0 };
  const imgAttr: ImageAttr = {
    brightness: 0,
    contrast: 0,
    effect: ImageEffect.RealPic,
    binDataId: 0,
  };
  const padding = defaultPadding();
  let hasPos = false;

  // 요소 속성
  common.zOrder = getAttrInt(el, 'zOrder') ?? 0;
  common.textWrap = parseTextWrap(getAttr(el, 'textWrap'));
  common.instanceId = getAttrInt(el, 'instid') ?? 0;
  shapeAttr.groupLevel = getAttrInt(el, 'groupLevel') ?? 0;

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'sz':
        if ((getAttrInt(child, 'width') ?? 0) > 0) common.width = getAttrInt(child, 'width')!;
        if ((getAttrInt(child, 'height') ?? 0) > 0) common.height = getAttrInt(child, 'height')!;
        break;
      case 'curSz': {
        const w = getAttrInt(child, 'width') ?? 0;
        const h = getAttrInt(child, 'height') ?? 0;
        shapeAttr.currentWidth = w;
        shapeAttr.currentHeight = h;
        if (w > 0) common.width = w;
        if (h > 0) common.height = h;
        break;
      }
      case 'orgSz': {
        const w = getAttrInt(child, 'width') ?? 0;
        const h = getAttrInt(child, 'height') ?? 0;
        shapeAttr.originalWidth = w;
        shapeAttr.originalHeight = h;
        if (common.width === 0) common.width = w;
        if (common.height === 0) common.height = h;
        break;
      }
      case 'pos':
        hasPos = true;
        parseObjPos(child, common);
        break;
      case 'offset':
        parseObjOffset(child, common, shapeAttr, hasPos);
        break;
      case 'outMargin':
        common.margin.left = getAttrInt(child, 'left') ?? 0;
        common.margin.right = getAttrInt(child, 'right') ?? 0;
        common.margin.top = getAttrInt(child, 'top') ?? 0;
        common.margin.bottom = getAttrInt(child, 'bottom') ?? 0;
        break;
      case 'inMargin':
        padding.left = getAttrInt(child, 'left') ?? 0;
        padding.right = getAttrInt(child, 'right') ?? 0;
        padding.top = getAttrInt(child, 'top') ?? 0;
        padding.bottom = getAttrInt(child, 'bottom') ?? 0;
        break;
      case 'imgClip':
        crop.left = getAttrInt(child, 'left') ?? 0;
        crop.right = getAttrInt(child, 'right') ?? 0;
        crop.top = getAttrInt(child, 'top') ?? 0;
        crop.bottom = getAttrInt(child, 'bottom') ?? 0;
        break;
      case 'img':
      case 'image': {
        const ref = getAttr(child, 'binaryItemIDRef') ?? '';
        const num = ref.replace(/\D/g, '');
        imgAttr.binDataId = parseInt(num, 10) || 0;
        imgAttr.brightness = getAttrInt(child, 'bright') ?? 0;
        imgAttr.contrast = getAttrInt(child, 'contrast') ?? 0;
        const eff = getAttr(child, 'effect');
        if (eff === 'GRAY_SCALE') imgAttr.effect = ImageEffect.GrayScale;
        else if (eff === 'BLACK_WHITE') imgAttr.effect = ImageEffect.BlackWhite;
        break;
      }
      case 'renderingInfo':
        parseRenderingInfo(child, shapeAttr);
        break;
    }
  }

  return {
    common,
    shapeAttr,
    borderColor: 0,
    borderWidth: 0,
    borderAttr: { color: 0, width: 0, attr: 0, outlineStyle: 0 },
    borderX: [0, 0, 0, 0],
    borderY: [0, 0, 0, 0],
    crop,
    padding,
    imageAttr: imgAttr,
    borderOpacity: 0,
    instanceId: common.instanceId,
    caption: undefined,
  };
}

// ─── Shape Objects ──────────────────────────────────────

function parseShapeObject(shapeType: string, el: XmlElement): ShapeObject {
  const common = defaultCommon();
  const shapeAttr = defaultShapeAttr();
  let borderLine: ShapeBorderLine = { color: 0, width: 0, attr: 0, outlineStyle: 0 };
  let fill: Fill = { fillType: FillType.None, alpha: 255, solid: undefined, gradient: undefined, image: undefined };
  let textBox: TextBox | undefined;
  let hasPos = false;
  const xCoords = [0, 0, 0, 0];
  const yCoords = [0, 0, 0, 0];

  // 요소 속성
  common.zOrder = getAttrInt(el, 'zOrder') ?? 0;
  common.textWrap = parseTextWrap(getAttr(el, 'textWrap'));
  common.instanceId = getAttrInt(el, 'instid') ?? 0;
  shapeAttr.groupLevel = getAttrInt(el, 'groupLevel') ?? 0;

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'sz':
      case 'curSz':
      case 'orgSz':
      case 'pos':
      case 'offset':
      case 'outMargin':
        parseObjectLayoutChild(tag, child, common, shapeAttr, hasPos);
        if (tag === 'pos') hasPos = true;
        break;
      case 'lineShape':
        borderLine = parseLineShapeAttr(child);
        break;
      case 'drawText':
        textBox = parseDrawText(child, common.width);
        break;
      case 'pt0':
        xCoords[0] = getAttrInt(child, 'x') ?? 0;
        yCoords[0] = getAttrInt(child, 'y') ?? 0;
        break;
      case 'pt1':
        xCoords[1] = getAttrInt(child, 'x') ?? 0;
        yCoords[1] = getAttrInt(child, 'y') ?? 0;
        break;
      case 'pt2':
        xCoords[2] = getAttrInt(child, 'x') ?? 0;
        yCoords[2] = getAttrInt(child, 'y') ?? 0;
        break;
      case 'pt3':
        xCoords[3] = getAttrInt(child, 'x') ?? 0;
        yCoords[3] = getAttrInt(child, 'y') ?? 0;
        break;
      case 'renderingInfo':
        parseRenderingInfo(child, shapeAttr);
        break;
      case 'fillBrush':
        fill = parseShapeFillBrush(child);
        break;
    }
  }

  // curSz width=0이면 orgSz에서 폴백
  if (shapeAttr.currentWidth === 0 && shapeAttr.originalWidth > 0) {
    shapeAttr.currentWidth = shapeAttr.originalWidth;
    if (common.width === 0) common.width = shapeAttr.originalWidth;
  }

  const drawing: DrawingObjAttr = {
    ...defaultDrawing(),
    shapeAttr,
    borderLine,
    fill,
    textBox,
  };

  switch (shapeType) {
    case 'rect':
      return { kind: 'rectangle', data: { common, drawing, roundRate: 0, xCoords, yCoords } };
    case 'ellipse':
      return { kind: 'ellipse', data: { common, drawing, attr: 0, center: { x: 0, y: 0 }, axis1: { x: 0, y: 0 }, axis2: { x: 0, y: 0 }, start1: { x: 0, y: 0 }, end1: { x: 0, y: 0 }, start2: { x: 0, y: 0 }, end2: { x: 0, y: 0 } } };
    case 'line':
      return { kind: 'line', data: { common, drawing, start: { x: xCoords[0], y: yCoords[0] }, end: { x: xCoords[1], y: yCoords[1] }, startedRightOrBottom: false, connector: undefined } };
    case 'arc':
      return { kind: 'arc', data: { common, drawing, arcType: 0, center: { x: 0, y: 0 }, axis1: { x: 0, y: 0 }, axis2: { x: 0, y: 0 } } };
    case 'polygon':
      return { kind: 'polygon', data: { common, drawing, points: [] } };
    case 'curve':
      return { kind: 'curve', data: { common, drawing, points: [], segmentTypes: [] } };
    default:
      return { kind: 'rectangle', data: { common, drawing, roundRate: 0, xCoords, yCoords } };
  }
}

// ─── Container (Group) ──────────────────────────────────

function parseContainer(el: XmlElement): ShapeObject {
  const common = defaultCommon();
  const shapeAttr = defaultShapeAttr();
  let hasPos = false;
  const children: ShapeObject[] = [];

  common.zOrder = getAttrInt(el, 'zOrder') ?? 0;
  common.textWrap = parseTextWrap(getAttr(el, 'textWrap'));
  common.instanceId = getAttrInt(el, 'instid') ?? 0;
  shapeAttr.groupLevel = getAttrInt(el, 'groupLevel') ?? 0;

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'sz':
      case 'curSz':
      case 'orgSz':
      case 'pos':
      case 'offset':
      case 'outMargin':
        parseObjectLayoutChild(tag, child, common, shapeAttr, hasPos);
        if (tag === 'pos') hasPos = true;
        break;
      case 'pic': {
        const pic = parsePicture(child);
        children.push({ kind: 'picture', data: pic });
        break;
      }
      case 'rect':
      case 'ellipse':
      case 'line':
      case 'arc':
      case 'polygon':
      case 'curve':
        children.push(parseShapeObject(tag, child));
        break;
      case 'container':
        children.push(parseContainer(child));
        break;
      case 'renderingInfo':
        parseRenderingInfo(child, shapeAttr);
        break;
    }
  }

  return {
    kind: 'group',
    data: {
      common,
      shapeAttr,
      children,
      caption: undefined,
    },
  };
}

// ─── Ctrl ───────────────────────────────────────────────

function parseCtrl(el: XmlElement, controls: Control[], textParts: string[]): void {
  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'colPr':
        controls.push({ kind: 'columnDef', data: parseColPr(child) });
        break;
      case 'header': {
        const header: Header = {
          applyTo: parseApplyPageType(getAttr(child, 'applyPageType')),
          paragraphs: parseSublistParagraphs(child),
        };
        controls.push({ kind: 'header', data: header });
        break;
      }
      case 'footer': {
        const footer: Footer = {
          applyTo: parseApplyPageType(getAttr(child, 'applyPageType')),
          paragraphs: parseSublistParagraphs(child),
        };
        controls.push({ kind: 'footer', data: footer });
        break;
      }
      case 'footNote': {
        const fn: Footnote = {
          number: getAttrInt(child, 'number') ?? 0,
          paragraphs: parseSublistParagraphs(child),
        };
        controls.push({ kind: 'footnote', data: fn });
        break;
      }
      case 'endNote': {
        const en: Endnote = {
          number: getAttrInt(child, 'number') ?? 0,
          paragraphs: parseSublistParagraphs(child),
        };
        controls.push({ kind: 'endnote', data: en });
        break;
      }
      case 'autoNum': {
        const an = parseAutoNumElement(child);
        controls.push({ kind: 'autoNumber', data: an });
        textParts.push(' ');
        break;
      }
      case 'hiddenComment': {
        const hc: HiddenComment = { paragraphs: parseSublistParagraphs(child) };
        controls.push({ kind: 'hiddenComment', data: hc });
        break;
      }
      case 'fieldBegin': {
        const f = parseFieldBegin(child);
        controls.push({ kind: 'field', data: f });
        textParts.push('\u0003');
        break;
      }
      case 'fieldEnd':
        textParts.push('\u0004');
        break;
      case 'pageHiding': {
        const ph = parsePageHiding(child);
        controls.push({ kind: 'pageHide', data: ph });
        break;
      }
      case 'pageNum': {
        const pn = parsePageNum(child);
        controls.push({ kind: 'pageNumberPos', data: pn });
        break;
      }
      case 'bookmark': {
        const bm: Bookmark = { name: getAttr(child, 'name') ?? '' };
        controls.push({ kind: 'bookmark', data: bm });
        break;
      }
      case 'newNum': {
        const nn = parseNewNum(child);
        controls.push({ kind: 'newNumber', data: nn });
        break;
      }
    }
  }
}

// ─── Ctrl helpers ───────────────────────────────────────

function parseAutoNumElement(el: XmlElement): AutoNumber {
  const an: AutoNumber = {
    numberType: parseNumType(getAttr(el, 'numType')),
    format: 0,
    superscript: false,
    assignedNumber: getAttrInt(el, 'num') ?? 0,
    number: getAttrInt(el, 'num') ?? 0,
    userSymbol: '',
    prefixChar: '',
    suffixChar: '',
  };

  // autoNumFormat 자식
  for (const child of el.children) {
    if (localName(child.tag) === 'autoNumFormat') {
      an.format = getAttrInt(child, 'type') ?? 0;
      an.userSymbol = getAttr(child, 'userChar') ?? '';
      an.prefixChar = getAttr(child, 'prefixChar') ?? '';
      an.suffixChar = getAttr(child, 'suffixChar') ?? '';
      an.superscript = getAttrBool(child, 'supscript');
    }
  }

  return an;
}

function parseFieldBegin(el: XmlElement): Field {
  const f: Field = {
    fieldType: parseFieldType(getAttr(el, 'type')),
    command: getAttr(el, 'name') ?? '',
    properties: 0,
    extraProperties: 0,
    fieldId: 0,
    ctrlId: 0,
    ctrlDataName: undefined,
    memoIndex: 0,
  };

  // parameters 자식
  for (const child of el.children) {
    if (localName(child.tag) === 'parameters') {
      parseFieldParameters(child, f);
    }
  }

  return f;
}

function parseFieldParameters(el: XmlElement, field: Field): void {
  for (const child of el.children) {
    if (localName(child.tag) === 'stringParam') {
      if (getAttr(child, 'name') === 'Command' && child.text) {
        field.command = child.text;
      }
    }
  }
}

function parsePageHiding(el: XmlElement): PageHide {
  return {
    hideHeader: getAttrBool(el, 'hideHeader'),
    hideFooter: getAttrBool(el, 'hideFooter'),
    hideMasterPage: getAttrBool(el, 'hideMasterPage'),
    hideBorder: getAttrBool(el, 'hideBorder'),
    hideFill: getAttrBool(el, 'hideFill'),
    hidePageNum: getAttrBool(el, 'hidePageNum'),
  };
}

function parsePageNum(el: XmlElement): PageNumberPos {
  return {
    format: parsePageNumFormat(getAttr(el, 'formatType')),
    position: parsePageNumPosition(getAttr(el, 'pos')),
    userSymbol: '',
    prefixChar: '',
    suffixChar: '',
    dashChar: getAttr(el, 'sideChar') ?? '-',
  };
}

function parsePageNumPosition(s: string | undefined): number {
  switch (s) {
    case 'NONE': return 0;
    case 'TOP_LEFT': return 1;
    case 'TOP_CENTER': return 2;
    case 'TOP_RIGHT': return 3;
    case 'BOTTOM_LEFT': return 4;
    case 'BOTTOM_CENTER': return 5;
    case 'BOTTOM_RIGHT': return 6;
    case 'OUTSIDE_TOP': return 7;
    case 'OUTSIDE_BOTTOM': return 8;
    case 'INSIDE_TOP': return 9;
    case 'INSIDE_BOTTOM': return 10;
    default: return 5;
  }
}

function parsePageNumFormat(s: string | undefined): number {
  switch (s) {
    case 'DIGIT': return 0;
    case 'CIRCLE_DIGIT': return 1;
    case 'ROMAN_CAPITAL': return 2;
    case 'ROMAN_SMALL': return 3;
    case 'LATIN_CAPITAL': return 4;
    case 'LATIN_SMALL': return 5;
    case 'HANGUL': return 6;
    case 'HANJA': return 7;
    default: return 0;
  }
}

function parseNewNum(el: XmlElement): NewNumber {
  return {
    numberType: parseNumType(getAttr(el, 'numType')),
    number: getAttrInt(el, 'num') ?? 0,
  };
}

function parseNumType(s: string | undefined): AutoNumberType {
  switch (s) {
    case 'PAGE': return AutoNumberType.Page;
    case 'FOOTNOTE': return AutoNumberType.Footnote;
    case 'ENDNOTE': return AutoNumberType.Endnote;
    case 'FIGURE':
    case 'PICTURE':
      return AutoNumberType.Picture;
    case 'TABLE': return AutoNumberType.Table;
    case 'EQUATION': return AutoNumberType.Equation;
    default: return AutoNumberType.Page;
  }
}

function parseFieldType(s: string | undefined): FieldType {
  switch (s) {
    case 'DATE': return FieldType.Date;
    case 'DOC_DATE':
    case 'DOCDATE':
      return FieldType.DocDate;
    case 'PATH': return FieldType.Path;
    case 'BOOKMARK': return FieldType.Bookmark;
    case 'MAILMERGE': return FieldType.MailMerge;
    case 'CROSSREF': return FieldType.CrossRef;
    case 'FORMULA': return FieldType.Formula;
    case 'CLICK_HERE':
    case 'CLICKHERE':
      return FieldType.ClickHere;
    case 'SUMMARY': return FieldType.Summary;
    case 'USER_INFO':
    case 'USERINFO':
      return FieldType.UserInfo;
    case 'HYPERLINK': return FieldType.Hyperlink;
    case 'MEMO': return FieldType.Memo;
    case 'PRIVATE_INFO':
    case 'PRIVATEINFO':
      return FieldType.PrivateInfoSecurity;
    case 'TABLE_OF_CONTENTS':
    case 'TABLEOFCONTENTS':
      return FieldType.TableOfContents;
    default: return FieldType.Unknown;
  }
}

function parseApplyPageType(s: string | undefined): HeaderFooterApply {
  switch (s) {
    case 'EVEN': return HeaderFooterApply.Even;
    case 'ODD': return HeaderFooterApply.Odd;
    default: return HeaderFooterApply.Both;
  }
}

/** 서브리스트 내의 문단들을 파싱한다. */
function parseSublistParagraphs(parentEl: XmlElement): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  // subList 자식 또는 직접 p 자식을 모두 탐색
  for (const child of parentEl.children) {
    const tag = localName(child.tag);
    if (tag === 'p') {
      const { paragraph } = parseParagraph(child);
      paragraphs.push(paragraph);
    } else if (tag === 'subList') {
      for (const pEl of child.children) {
        if (localName(pEl.tag) === 'p') {
          const { paragraph } = parseParagraph(pEl);
          paragraphs.push(paragraph);
        }
      }
    }
  }
  return paragraphs;
}

// ─── Compose (CharOverlap) ──────────────────────────────

function parseCompose(el: XmlElement): CharOverlap {
  const co: CharOverlap = {
    chars: [],
    borderType: parseComposeBorderType(getAttr(el, 'circleType')),
    innerCharSize: getAttrInt(el, 'charSz') ?? 0,
    expansion: getAttr(el, 'composeType') === 'OVERLAP' ? 1 : 0,
    charShapeIds: [],
  };

  for (const child of el.children) {
    const tag = localName(child.tag);
    if (tag === 'composeText' && child.text) {
      co.chars = [...child.text];
    }
    if (tag === 'charPr') {
      const id = getAttrInt(child, 'prIDRef');
      if (id !== undefined) co.charShapeIds.push(id);
    }
  }

  return co;
}

function parseComposeBorderType(s: string | undefined): number {
  switch (s) {
    case 'CHAR': return 0;
    case 'SHAPE_CIRCLE': return 1;
    case 'SHAPE_REVERSAL_CIRCLE': return 2;
    case 'SHAPE_RECTANGLE': return 3;
    case 'SHAPE_REVERSAL_RECTANGLE': return 4;
    case 'SHAPE_TRIANGLE': return 5;
    case 'SHAPE_REVERSAL_TIRANGLE': return 6;
    default: return 0;
  }
}

// ─── Dutmal (Ruby) ──────────────────────────────────────

function parseDutmal(el: XmlElement): Ruby {
  const ruby: Ruby = { rubyText: '', alignment: 0 };

  const posType = getAttr(el, 'posType');
  if (posType === 'BOTTOM') ruby.alignment = 1;

  const align = getAttr(el, 'align');
  if (align === 'RIGHT') ruby.alignment = 1;
  else if (align === 'CENTER') ruby.alignment = 2;

  for (const child of el.children) {
    if (localName(child.tag) === 'subText' && child.text) {
      ruby.rubyText = child.text;
    }
  }

  return ruby;
}

// ─── Equation ───────────────────────────────────────────

function parseEquationElement(el: XmlElement): Equation {
  const common = defaultCommon();
  const shapeAttr = defaultShapeAttr();
  let hasPos = false;

  common.zOrder = getAttrInt(el, 'zOrder') ?? 0;
  common.textWrap = parseTextWrap(getAttr(el, 'textWrap'));
  common.instanceId = getAttrInt(el, 'instid') ?? 0;

  let script = '';
  const versionInfo = getAttr(el, 'version') ?? '';
  const baseline = getAttrInt(el, 'baseLine') ?? 0;
  const color = parseColorStr(getAttr(el, 'textColor') ?? '#000000');
  const fontSize = getAttrInt(el, 'baseUnit') ?? 1000;
  const fontName = getAttr(el, 'font') ?? '';

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'sz':
      case 'curSz':
      case 'orgSz':
      case 'pos':
      case 'offset':
      case 'outMargin':
        parseObjectLayoutChild(tag, child, common, shapeAttr, hasPos);
        if (tag === 'pos') hasPos = true;
        break;
      case 'script':
        if (child.text) script = child.text;
        break;
    }
  }

  return {
    common,
    script,
    fontSize,
    color,
    baseline,
    fontName,
    versionInfo,
  };
}

// ─── Object layout helpers ──────────────────────────────

function parseObjPos(el: XmlElement, common: CommonObjAttr): void {
  common.treatAsChar = getAttr(el, 'treatAsChar') === '1' || getAttr(el, 'treatAsChar') === 'true';
  common.vertRelTo = parseVertRelTo(getAttr(el, 'vertRelTo'));
  common.horzRelTo = parseHorzRelTo(getAttr(el, 'horzRelTo'));
  common.vertAlign = parseVertAlign(getAttr(el, 'vertAlign'));
  common.horzAlign = parseHorzAlign(getAttr(el, 'horzAlign'));
  const vOff = getAttrInt(el, 'vertOffset');
  const hOff = getAttrInt(el, 'horzOffset');
  if (vOff !== undefined) common.verticalOffset = vOff;
  if (hOff !== undefined) common.horizontalOffset = hOff;
}

function parseObjOffset(el: XmlElement, common: CommonObjAttr, shapeAttr: ShapeComponentAttr, hasPos: boolean): void {
  const x = getAttrInt(el, 'x') ?? 0;
  const y = getAttrInt(el, 'y') ?? 0;
  shapeAttr.offsetX = x;
  shapeAttr.offsetY = y;
  if (!hasPos) {
    common.horizontalOffset = x;
    common.verticalOffset = y;
  }
}

function parseObjectLayoutChild(tag: string, el: XmlElement, common: CommonObjAttr, shapeAttr: ShapeComponentAttr, hasPos: boolean): void {
  switch (tag) {
    case 'sz': {
      const w = getAttrInt(el, 'width') ?? 0;
      const h = getAttrInt(el, 'height') ?? 0;
      if (w > 0) common.width = w;
      if (h > 0) common.height = h;
      break;
    }
    case 'curSz': {
      const w = getAttrInt(el, 'width') ?? 0;
      const h = getAttrInt(el, 'height') ?? 0;
      shapeAttr.currentWidth = w;
      shapeAttr.currentHeight = h;
      if (w > 0) common.width = w;
      if (h > 0) common.height = h;
      break;
    }
    case 'orgSz': {
      const w = getAttrInt(el, 'width') ?? 0;
      const h = getAttrInt(el, 'height') ?? 0;
      shapeAttr.originalWidth = w;
      shapeAttr.originalHeight = h;
      if (common.width === 0) common.width = w;
      if (common.height === 0) common.height = h;
      break;
    }
    case 'pos':
      parseObjPos(el, common);
      break;
    case 'offset':
      parseObjOffset(el, common, shapeAttr, hasPos);
      break;
    case 'outMargin':
      common.margin.left = getAttrInt(el, 'left') ?? 0;
      common.margin.right = getAttrInt(el, 'right') ?? 0;
      common.margin.top = getAttrInt(el, 'top') ?? 0;
      common.margin.bottom = getAttrInt(el, 'bottom') ?? 0;
      break;
  }
}

function parseVertRelTo(s: string | undefined): VertRelTo {
  switch (s) {
    case 'PAPER': return VertRelTo.Paper;
    case 'PAGE': return VertRelTo.Page;
    default: return VertRelTo.Para;
  }
}

function parseHorzRelTo(s: string | undefined): HorzRelTo {
  switch (s) {
    case 'PAPER': return HorzRelTo.Paper;
    case 'PAGE': return HorzRelTo.Page;
    case 'COLUMN': return HorzRelTo.Column;
    default: return HorzRelTo.Para;
  }
}

function parseVertAlign(s: string | undefined): VertAlign {
  switch (s) {
    case 'TOP': return VertAlign.Top;
    case 'CENTER': return VertAlign.Center;
    case 'BOTTOM': return VertAlign.Bottom;
    case 'INSIDE': return VertAlign.Inside;
    case 'OUTSIDE': return VertAlign.Outside;
    default: return VertAlign.Top;
  }
}

function parseHorzAlign(s: string | undefined): HorzAlign {
  switch (s) {
    case 'LEFT': return HorzAlign.Left;
    case 'CENTER': return HorzAlign.Center;
    case 'RIGHT': return HorzAlign.Right;
    case 'INSIDE': return HorzAlign.Inside;
    case 'OUTSIDE': return HorzAlign.Outside;
    default: return HorzAlign.Left;
  }
}

function parseTextWrap(s: string | undefined): TextWrap {
  switch (s) {
    case 'SQUARE': return TextWrap.Square;
    case 'TIGHT': return TextWrap.Tight;
    case 'THROUGH': return TextWrap.Through;
    case 'TOP_AND_BOTTOM': return TextWrap.TopAndBottom;
    case 'BEHIND_TEXT': return TextWrap.BehindText;
    case 'IN_FRONT_OF_TEXT': return TextWrap.InFrontOfText;
    default: return TextWrap.Square;
  }
}

// ─── RenderingInfo ──────────────────────────────────────

function parseRenderingInfo(el: XmlElement, shapeAttr: ShapeComponentAttr): void {
  let trans: number[] = [1, 0, 0, 0, 1, 0]; // identity
  const scaRotPairs: Array<{ sca: number[]; rot: number[] }> = [];
  let pendingSca: number[] | undefined;

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'transMatrix':
        trans = readMatrix(child);
        break;
      case 'scaMatrix':
        pendingSca = readMatrix(child);
        break;
      case 'rotMatrix': {
        const rot = readMatrix(child);
        const sca = pendingSca ?? [1, 0, 0, 0, 1, 0];
        scaRotPairs.push({ sca, rot });
        pendingSca = undefined;
        break;
      }
    }
  }

  // sca만 있고 rot이 없는 경우
  if (pendingSca) {
    scaRotPairs.push({ sca: pendingSca, rot: [1, 0, 0, 0, 1, 0] });
  }

  // 합성: result = trans, 그 후 각 쌍마다 result = result * rot * sca
  let result = trans;
  for (const { sca, rot } of scaRotPairs) {
    result = composeMatrix(result, rot);
    result = composeMatrix(result, sca);
  }

  shapeAttr.renderSx = result[0];
  shapeAttr.renderB = result[1];
  shapeAttr.renderTx = result[2];
  shapeAttr.renderC = result[3];
  shapeAttr.renderSy = result[4];
  shapeAttr.renderTy = result[5];
}

function readMatrix(el: XmlElement): number[] {
  return [
    getAttrFloat(el, 'e1') ?? 0,
    getAttrFloat(el, 'e2') ?? 0,
    getAttrFloat(el, 'e3') ?? 0,
    getAttrFloat(el, 'e4') ?? 0,
    getAttrFloat(el, 'e5') ?? 0,
    getAttrFloat(el, 'e6') ?? 0,
  ];
}

function composeMatrix(a: number[], b: number[]): number[] {
  return [
    a[0] * b[0] + a[1] * b[3],          // a
    a[0] * b[1] + a[1] * b[4],          // b
    a[0] * b[2] + a[1] * b[5] + a[2],   // tx
    a[3] * b[0] + a[4] * b[3],          // c
    a[3] * b[1] + a[4] * b[4],          // d
    a[3] * b[2] + a[4] * b[5] + a[5],   // ty
  ];
}

// ─── LineShape / FillBrush ──────────────────────────────

function parseLineShapeAttr(el: XmlElement): ShapeBorderLine {
  const colorStr = getAttr(el, 'color') ?? '#000000';
  let color = 0;
  const hex = colorStr.startsWith('#') ? colorStr.slice(1) : colorStr;
  const v = parseInt(hex, 16);
  if (!isNaN(v)) color = v;

  const styleStr = getAttr(el, 'style') ?? 'SOLID';
  const styleVal = parseLineStyle(styleStr);

  return {
    color,
    width: getAttrInt(el, 'width') ?? 0,
    attr: styleVal,
    outlineStyle: parseOutlineStyleVal(getAttr(el, 'outlineStyle')),
  };
}

function parseLineStyle(s: string): number {
  switch (s) {
    case 'NONE': return 0;
    case 'SOLID': return 1;
    case 'DASH': return 2;
    case 'DOT': return 3;
    case 'DASH_DOT': return 4;
    case 'DASH_DOT_DOT': return 5;
    case 'LONG_DASH': return 6;
    case 'CIRCLE': return 7;
    case 'DOUBLE_SLIM': return 8;
    case 'SLIM_THICK': return 9;
    case 'THICK_SLIM': return 10;
    case 'SLIM_THICK_SLIM': return 11;
    default: return 1;
  }
}

function parseOutlineStyleVal(s: string | undefined): number {
  switch (s) {
    case 'OUTER': return 1;
    case 'INNER': return 2;
    default: return 0;
  }
}

function parseShapeFillBrush(el: XmlElement): Fill {
  const fill: Fill = { fillType: FillType.None, alpha: 255, solid: undefined, gradient: undefined, image: undefined };
  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'winBrush': {
        fill.fillType = FillType.Solid;
        const solid: SolidFill = {
          backgroundColor: parseColorStr(getAttr(child, 'faceColor') ?? '#FFFFFF'),
          patternColor: parseColorStr(getAttr(child, 'hatchColor') ?? '#000000'),
          patternType: 0,
        };
        const a = getAttrFloat(child, 'alpha');
        if (a !== undefined) fill.alpha = Math.round(Math.max(0, Math.min(1, a)) * 255);
        fill.solid = solid;
        break;
      }
      case 'gradation':
        fill.fillType = FillType.Gradient;
        fill.gradient = {
          gradientType: getAttrInt(child, 'type') ?? 0,
          angle: getAttrInt(child, 'angle') ?? 0,
          centerX: getAttrInt(child, 'centerX') ?? 0,
          centerY: getAttrInt(child, 'centerY') ?? 0,
          blur: 0,
          colors: [],
          positions: [],
        };
        break;
      case 'imgBrush':
        fill.fillType = FillType.Image;
        fill.image = {
          fillMode: parseImageFillModeStr(getAttr(child, 'mode')),
          brightness: 0,
          contrast: 0,
          effect: 0,
          binDataId: 0,
        };
        break;
    }
  }
  return fill;
}

function parseImageFillModeStr(s: string | undefined): ImageFillMode {
  switch (s) {
    case 'TILE':
    case 'TILE_ALL':
      return ImageFillMode.TileAll;
    case 'FIT':
    case 'FIT_TO_SIZE':
    case 'STRETCH':
    case 'TOTAL':
      return ImageFillMode.FitToSize;
    case 'CENTER':
      return ImageFillMode.Center;
    default:
      return ImageFillMode.TileAll;
  }
}

// ─── DrawText ───────────────────────────────────────────

function parseDrawText(el: XmlElement, maxWidth: number): TextBox {
  const tb: TextBox = {
    listAttr: 0,
    verticalAlign: VerticalAlign.Top,
    marginLeft: 0,
    marginRight: 0,
    marginTop: 0,
    marginBottom: 0,
    maxWidth,
    paragraphs: [],
  };

  for (const child of el.children) {
    const tag = localName(child.tag);
    if (tag === 'subList') {
      const vAlign = getAttr(child, 'vertAlign');
      if (vAlign === 'CENTER') tb.verticalAlign = VerticalAlign.Center;
      else if (vAlign === 'BOTTOM') tb.verticalAlign = VerticalAlign.Bottom;
      for (const pEl of child.children) {
        if (localName(pEl.tag) === 'p') {
          const { paragraph } = parseParagraph(pEl);
          tb.paragraphs.push(paragraph);
        }
      }
    } else if (tag === 'p') {
      const { paragraph } = parseParagraph(child);
      tb.paragraphs.push(paragraph);
    } else if (tag === 'textMargin') {
      tb.marginLeft = getAttrInt(child, 'left') ?? 0;
      tb.marginRight = getAttrInt(child, 'right') ?? 0;
      tb.marginTop = getAttrInt(child, 'top') ?? 0;
      tb.marginBottom = getAttrInt(child, 'bottom') ?? 0;
    }
  }

  return tb;
}

// ─── Utility ────────────────────────────────────────────

function calcUtf16LenFromParts(parts: string[]): number {
  let len = 0;
  for (const s of parts) {
    for (const c of s) {
      const code = c.codePointAt(0) ?? 0;
      len += (c === '\t') ? 8 : (code > 0xFFFF ? 2 : 1);
    }
  }
  return len;
}
