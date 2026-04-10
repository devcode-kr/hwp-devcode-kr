/**
 * header.xml 파싱 — HWPX 문서 메타데이터를 DocInfo로 변환
 *
 * header.xml은 글꼴, 글자모양, 문단모양, 스타일, 테두리/배경 등
 * 문서 전체에서 참조하는 리소스 테이블을 포함한다.
 */

import {
  parseXml,
  localName,
  findChild,
  findChildren,
  findElements,
  getAttr,
  getAttrInt,
  getAttrFloat,
  getAttrBool,
  parseColorStr,
  parseBorderWidth,
} from './utils.js';
import type { XmlElement } from './utils.js';
import type {
  DocInfo,
  DocProperties,
  Font,
  CharShape,
  ParaShape,
  Style,
  BorderFill,
  BorderLine,
  DiagonalLine,
  Fill,
  SolidFill,
  GradientFill,
  ImageFill,
  TabDef,
  TabItem,
  Numbering,
  NumberingHead,
} from '../../model/index.js';
import {
  Alignment,
  LineSpacingType,
  BorderLineType,
  FillType,
  ImageFillMode,
  UnderlineType,
  HeadType,
} from '../../model/index.js';

// ─── Defaults ───────────────────────────────────────────

function defaultDocInfo(): DocInfo {
  return {
    binDataList: [],
    fontFaces: [[], [], [], [], [], [], []], // 7개 언어 그룹
    borderFills: [],
    charShapes: [],
    tabDefs: [],
    numberings: [],
    bullets: [],
    paraShapes: [],
    styles: [],
  };
}

function defaultDocProperties(): DocProperties {
  return {
    sectionCount: 1,
    pageStartNum: 1,
    footnoteStartNum: 1,
    endnoteStartNum: 1,
    pictureStartNum: 1,
    tableStartNum: 1,
    equationStartNum: 1,
    caretListId: 0,
    caretParaId: 0,
    caretCharPos: 0,
  };
}

// ─── Main Parser ────────────────────────────────────────

/**
 * header.xml을 파싱하여 DocInfo와 DocProperties를 생성한다.
 */
export function parseHwpxHeader(xml: string): { docInfo: DocInfo; docProperties: DocProperties } {
  const root = parseXml(xml);
  const docInfo = defaultDocInfo();
  const docProps = defaultDocProperties();

  // beginNum
  for (const el of findElements(root, 'beginNum')) {
    parseBeginNum(el, docProps);
  }

  // fontfaces
  for (const fontfaceEl of findElements(root, 'fontface')) {
    const lang = getAttr(fontfaceEl, 'lang') ?? 'HANGUL';
    const groupIdx = fontGroupIndex(lang);
    for (const fontEl of findChildren(fontfaceEl, 'font')) {
      const name = getAttr(fontEl, 'face') ?? '';
      if (name) {
        const font: Font = {
          name,
          altType: 0,
          altName: undefined,
          defaultName: undefined,
        };
        docInfo.fontFaces[groupIdx].push(font);
      }
    }
  }

  // charProperties
  for (const el of findElements(root, 'charPr')) {
    docInfo.charShapes.push(parseCharShape(el));
  }

  // paraProperties
  for (const el of findElements(root, 'paraPr')) {
    docInfo.paraShapes.push(parseParaShape(el));
  }

  // styles
  for (const el of findElements(root, 'style')) {
    docInfo.styles.push(parseStyle(el));
  }

  // borderFills
  for (const el of findElements(root, 'borderFill')) {
    docInfo.borderFills.push(parseBorderFill(el));
  }

  // tabDefs
  for (const el of findElements(root, 'tabPr')) {
    docInfo.tabDefs.push(parseTabDef(el));
  }

  // numberings
  for (const el of findElements(root, 'numbering')) {
    docInfo.numberings.push(parseNumbering(el));
  }

  return { docInfo, docProperties: docProps };
}

// ─── Helper: font group index ───────────────────────────

function fontGroupIndex(lang: string): number {
  switch (lang) {
    case 'HANGUL': return 0;
    case 'LATIN': return 1;
    case 'HANJA': return 2;
    case 'JAPANESE': return 3;
    case 'OTHER': return 4;
    case 'SYMBOL': return 5;
    case 'USER': return 6;
    default: return 0;
  }
}

// ─── beginNum ───────────────────────────────────────────

function parseBeginNum(el: XmlElement, props: DocProperties): void {
  const page = getAttrInt(el, 'page');
  const footnote = getAttrInt(el, 'footnote');
  const endnote = getAttrInt(el, 'endnote');
  const pic = getAttrInt(el, 'pic');
  const tbl = getAttrInt(el, 'tbl');
  const equation = getAttrInt(el, 'equation');
  if (page !== undefined) props.pageStartNum = page;
  if (footnote !== undefined) props.footnoteStartNum = footnote;
  if (endnote !== undefined) props.endnoteStartNum = endnote;
  if (pic !== undefined) props.pictureStartNum = pic;
  if (tbl !== undefined) props.tableStartNum = tbl;
  if (equation !== undefined) props.equationStartNum = equation;
}

// ─── CharShape ──────────────────────────────────────────

function parseCharShape(el: XmlElement): CharShape {
  const cs: CharShape = {
    fontIds: [0, 0, 0, 0, 0, 0, 0],
    ratios: [100, 100, 100, 100, 100, 100, 100],
    spacings: [0, 0, 0, 0, 0, 0, 0],
    relativeSizes: [100, 100, 100, 100, 100, 100, 100],
    charOffsets: [0, 0, 0, 0, 0, 0, 0],
    baseSize: getAttrInt(el, 'height') ?? 1000,
    attr: 0,
    italic: false,
    bold: false,
    underlineType: UnderlineType.None,
    outlineType: 0,
    shadowType: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    textColor: parseColorStr(getAttr(el, 'textColor') ?? '#000000'),
    underlineColor: 0,
    shadeColor: parseColorStr(getAttr(el, 'shadeColor') ?? 'none'),
    shadowColor: 0,
    borderFillId: getAttrInt(el, 'borderFillIDRef') ?? 0,
    strikeColor: 0,
    strikethrough: false,
    subscript: false,
    superscript: false,
    emboss: false,
    engrave: false,
    emphasisDot: 0,
    underlineShape: 0,
    strikeShape: 0,
    kerning: false,
  };

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'fontRef':
        parseLang7(child, cs.fontIds, parseInt);
        break;
      case 'ratio':
        parseLang7(child, cs.ratios, parseInt);
        break;
      case 'spacing':
        parseLang7(child, cs.spacings, parseInt);
        break;
      case 'relSz':
        parseLang7(child, cs.relativeSizes, parseInt);
        break;
      case 'offset':
        parseLang7(child, cs.charOffsets, parseInt);
        break;
      case 'bold':
        cs.bold = true;
        break;
      case 'italic':
        cs.italic = true;
        break;
      case 'underline':
        cs.underlineType = parseUnderlineType(getAttr(child, 'type'));
        cs.underlineColor = parseColorStr(getAttr(child, 'color') ?? '#000000');
        cs.underlineShape = parseLineShapeIndex(getAttr(child, 'shape'));
        break;
      case 'strikeout':
        cs.strikeShape = parseLineShapeIndex(getAttr(child, 'shape'));
        cs.strikethrough = getAttr(child, 'shape') !== 'NONE' && getAttr(child, 'shape') !== '3D';
        cs.strikeColor = parseColorStr(getAttr(child, 'color') ?? '#000000');
        break;
      case 'outline':
        cs.outlineType = parseOutlineType(getAttr(child, 'type'));
        break;
      case 'shadow': {
        const sType = getAttr(child, 'type');
        cs.shadowType = (sType === 'DROP' || sType === 'CONTINUOUS') ? 1 : 0;
        cs.shadowColor = parseColorStr(getAttr(child, 'color') ?? '#000000');
        break;
      }
      case 'emboss':
        cs.attr |= (1 << 13);
        cs.emboss = true;
        break;
      case 'engrave':
        cs.attr |= (1 << 14);
        cs.engrave = true;
        break;
      case 'supscript':
        cs.superscript = true;
        break;
      case 'subscript':
        cs.subscript = true;
        break;
    }
  }

  return cs;
}

/** 7개 언어 그룹 속성을 배열에 파싱 */
function parseLang7(el: XmlElement, arr: number[], parser: (s: string, radix?: number) => number): void {
  const keys = ['hangul', 'latin', 'hanja', 'japanese', 'other', 'symbol', 'user'];
  for (let i = 0; i < keys.length; i++) {
    const val = getAttr(el, keys[i]);
    if (val !== undefined) {
      const n = parser(val, 10);
      if (!isNaN(n)) arr[i] = n;
    }
  }
}

function parseUnderlineType(s: string | undefined): UnderlineType {
  switch (s) {
    case 'BOTTOM': return UnderlineType.Bottom;
    case 'TOP': return UnderlineType.Top;
    default: return UnderlineType.None;
  }
}

function parseLineShapeIndex(s: string | undefined): number {
  switch (s) {
    case 'SOLID': return 0;
    case 'DASH': return 1;
    case 'DOT': return 2;
    case 'DASH_DOT': return 3;
    case 'DASH_DOT_DOT': return 4;
    case 'LONG_DASH': return 5;
    case 'CIRCLE': return 6;
    case 'DOUBLE_SLIM': return 7;
    case 'SLIM_THICK': return 8;
    case 'THICK_SLIM': return 9;
    case 'SLIM_THICK_SLIM': return 10;
    case 'WAVE': return 11;
    case 'DOUBLE_WAVE': return 12;
    default: return 0;
  }
}

function parseOutlineType(s: string | undefined): number {
  switch (s) {
    case 'SOLID': return 1;
    case 'DASH': return 2;
    case 'DOT': return 3;
    default: return 0;
  }
}

// ─── ParaShape ──────────────────────────────────────────

function parseParaShape(el: XmlElement): ParaShape {
  const ps: ParaShape = {
    attr1: 0,
    marginLeft: 0,
    marginRight: 0,
    indent: 0,
    spacingBefore: 0,
    spacingAfter: 0,
    lineSpacing: 160,
    alignment: Alignment.Justify,
    lineSpacingType: LineSpacingType.Percent,
    tabDefId: getAttrInt(el, 'tabPrIDRef') ?? 0,
    numberingId: 0,
    borderFillId: 0,
    borderSpacing: [0, 0, 0, 0],
    attr2: 0,
    attr3: 0,
    lineSpacingV2: 0,
    headType: HeadType.None,
    paraLevel: 0,
  };

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'align':
        ps.alignment = parseAlignment(getAttr(child, 'horizontal'));
        break;
      case 'heading':
        ps.headType = parseHeadType(getAttr(child, 'type'));
        ps.numberingId = getAttrInt(child, 'idRef') ?? 0;
        ps.paraLevel = getAttrInt(child, 'level') ?? 0;
        break;
      case 'margin':
        ps.marginLeft = getAttrInt(child, 'left') ?? 0;
        ps.marginRight = getAttrInt(child, 'right') ?? 0;
        ps.indent = getAttrInt(child, 'indent') ?? 0;
        ps.spacingBefore = getAttrInt(child, 'prev') ?? 0;
        ps.spacingAfter = getAttrInt(child, 'next') ?? 0;
        break;
      case 'lineSpacing':
        ps.lineSpacingType = parseLineSpacingType(getAttr(child, 'type'));
        ps.lineSpacing = getAttrInt(child, 'value') ?? ps.lineSpacing;
        break;
      case 'border':
        ps.borderFillId = getAttrInt(child, 'borderFillIDRef') ?? 0;
        ps.borderSpacing[0] = getAttrInt(child, 'offsetLeft') ?? 0;
        ps.borderSpacing[1] = getAttrInt(child, 'offsetRight') ?? 0;
        ps.borderSpacing[2] = getAttrInt(child, 'offsetTop') ?? 0;
        ps.borderSpacing[3] = getAttrInt(child, 'offsetBottom') ?? 0;
        break;
      case 'breakSetting':
        if (getAttrBool(child, 'widowOrphan')) ps.attr2 |= (1 << 5);
        if (getAttrBool(child, 'keepWithNext')) ps.attr2 |= (1 << 6);
        if (getAttrBool(child, 'keepLines')) ps.attr2 |= (1 << 7);
        if (getAttrBool(child, 'pageBreakBefore')) ps.attr2 |= (1 << 8);
        break;
      case 'autoSpacing':
        if (getAttrBool(child, 'eAsianEng')) ps.attr1 |= (1 << 20);
        if (getAttrBool(child, 'eAsianNum')) ps.attr1 |= (1 << 21);
        break;
      case 'switch':
        parseParaShapeSwitch(child, ps);
        break;
    }
  }

  return ps;
}

function parseAlignment(s: string | undefined): Alignment {
  switch (s) {
    case 'JUSTIFY': return Alignment.Justify;
    case 'LEFT': return Alignment.Left;
    case 'RIGHT': return Alignment.Right;
    case 'CENTER': return Alignment.Center;
    case 'DISTRIBUTE': return Alignment.Distribute;
    default: return Alignment.Justify;
  }
}

function parseHeadType(s: string | undefined): HeadType {
  switch (s) {
    case 'OUTLINE': return HeadType.Outline;
    case 'NUMBER':
    case 'NUMBERING':
      return HeadType.Number;
    case 'BULLET': return HeadType.Bullet;
    default: return HeadType.None;
  }
}

function parseLineSpacingType(s: string | undefined): LineSpacingType {
  switch (s) {
    case 'PERCENT': return LineSpacingType.Percent;
    case 'FIXED': return LineSpacingType.Fixed;
    case 'SPACEONLY':
    case 'SPACE_ONLY':
      return LineSpacingType.SpaceOnly;
    case 'MINIMUM':
    case 'AT_LEAST':
      return LineSpacingType.Minimum;
    default: return LineSpacingType.Percent;
  }
}

/** <switch>/<case>/<default> 네임스페이스 분기 처리 */
function parseParaShapeSwitch(switchEl: XmlElement, ps: ParaShape): void {
  let foundCase = false;
  // default 값 임시 저장
  let defMarginLeft: number | undefined;
  let defMarginRight: number | undefined;
  let defIndent: number | undefined;
  let defPrev: number | undefined;
  let defNext: number | undefined;
  let defLineSpacingType: LineSpacingType | undefined;
  let defLineSpacing: number | undefined;

  for (const child of switchEl.children) {
    const tag = localName(child.tag);
    if (tag === 'case') {
      // HwpUnitChar case 확인
      const isHwpUnitChar = Object.values(child.attrs).some(v => v.includes('HwpUnitChar'));
      if (isHwpUnitChar) {
        applySwitchValues(child, ps, true);
        foundCase = true;
      }
    } else if (tag === 'default') {
      // default 값 수집
      for (const defChild of child.children) {
        const dtag = localName(defChild.tag);
        if (dtag === 'margin' || dtag === 'left' || dtag === 'right' || dtag === 'intent' || dtag === 'prev' || dtag === 'next') {
          const val = getAttrInt(defChild, 'value');
          if (val !== undefined) {
            switch (dtag) {
              case 'left': defMarginLeft = val; break;
              case 'right': defMarginRight = val; break;
              case 'intent': defIndent = val; break;
              case 'prev': defPrev = val; break;
              case 'next': defNext = val; break;
            }
          }
        }
        if (dtag === 'lineSpacing') {
          defLineSpacingType = parseLineSpacingType(getAttr(defChild, 'type'));
          defLineSpacing = getAttrInt(defChild, 'value');
        }
      }
    }
  }

  // case가 없으면 default 적용
  if (!foundCase) {
    if (defMarginLeft !== undefined) ps.marginLeft = defMarginLeft;
    if (defMarginRight !== undefined) ps.marginRight = defMarginRight;
    if (defIndent !== undefined) ps.indent = defIndent;
    if (defPrev !== undefined) ps.spacingBefore = defPrev;
    if (defNext !== undefined) ps.spacingAfter = defNext;
    if (defLineSpacingType !== undefined) ps.lineSpacingType = defLineSpacingType;
    if (defLineSpacing !== undefined) ps.lineSpacing = defLineSpacing;
  }
}

function applySwitchValues(caseEl: XmlElement, ps: ParaShape, is2xScale: boolean): void {
  for (const child of caseEl.children) {
    const tag = localName(child.tag);
    if (tag === 'left' || tag === 'right' || tag === 'intent' || tag === 'prev' || tag === 'next') {
      const val = getAttrInt(child, 'value');
      if (val !== undefined) {
        const v = is2xScale ? val * 2 : val;
        switch (tag) {
          case 'left': ps.marginLeft = v; break;
          case 'right': ps.marginRight = v; break;
          case 'intent': ps.indent = v; break;
          case 'prev': ps.spacingBefore = v; break;
          case 'next': ps.spacingAfter = v; break;
        }
      }
    }
    if (tag === 'lineSpacing') {
      const lsType = parseLineSpacingType(getAttr(child, 'type'));
      const lsVal = getAttrInt(child, 'value');
      if (lsType !== undefined) ps.lineSpacingType = lsType;
      if (lsVal !== undefined) {
        const effectiveType = lsType ?? ps.lineSpacingType;
        ps.lineSpacing = (is2xScale && effectiveType !== LineSpacingType.Percent) ? lsVal * 2 : lsVal;
      }
    }
    // 재귀: margin 등 하위에 left/right 등이 들어있을 수 있음
    if (tag === 'margin') {
      applySwitchValues(child, ps, is2xScale);
    }
  }
}

// ─── Style ──────────────────────────────────────────────

function parseStyle(el: XmlElement): Style {
  const typeStr = getAttr(el, 'type');
  return {
    localName: getAttr(el, 'name') ?? '',
    englishName: getAttr(el, 'engName') ?? '',
    styleType: (typeStr === 'CHAR' || typeStr === 'CHARACTER') ? 1 : 0,
    paraShapeId: getAttrInt(el, 'paraPrIDRef') ?? 0,
    charShapeId: getAttrInt(el, 'charPrIDRef') ?? 0,
    nextStyleId: getAttrInt(el, 'nextStyleIDRef') ?? 0,
  };
}

// ─── BorderFill ─────────────────────────────────────────

function parseBorderFill(el: XmlElement): BorderFill {
  const bf: BorderFill = {
    attr: 0,
    borders: [defaultBorderLine(), defaultBorderLine(), defaultBorderLine(), defaultBorderLine()],
    diagonal: defaultDiagonalLine(),
    fill: defaultFill(),
  };

  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'leftBorder':
        parseBorderLineAttrs(child, bf.borders[0]);
        break;
      case 'rightBorder':
        parseBorderLineAttrs(child, bf.borders[1]);
        break;
      case 'topBorder':
        parseBorderLineAttrs(child, bf.borders[2]);
        break;
      case 'bottomBorder':
        parseBorderLineAttrs(child, bf.borders[3]);
        break;
      case 'diagonal':
      case 'slash':
        bf.diagonal.diagonalType = getAttrInt(child, 'type') ?? 0;
        bf.diagonal.width = parseBorderWidth(getAttr(child, 'width') ?? '0.12 mm');
        bf.diagonal.color = parseColorStr(getAttr(child, 'color') ?? '#000000');
        break;
      case 'fillBrush':
        parseFillBrush(child, bf.fill);
        break;
      case 'winBrush':
        parseSolidFill(child, bf.fill);
        break;
      case 'gradation':
        parseGradientFill(child, bf.fill);
        break;
      case 'imgBrush':
        parseImageFillElement(child, bf.fill);
        break;
      case 'color':
        // gradation 자식 color
        if (bf.fill.gradient) {
          const val = getAttr(child, 'value');
          if (val) {
            bf.fill.gradient.colors.push(parseColorStr(val));
          }
        }
        break;
    }
  }

  return bf;
}

function parseBorderLineAttrs(el: XmlElement, bl: BorderLine): void {
  bl.lineType = parseBorderLineType(getAttr(el, 'type'));
  bl.width = parseBorderWidth(getAttr(el, 'width') ?? '0.12 mm');
  bl.color = parseColorStr(getAttr(el, 'color') ?? '#000000');
}

function parseFillBrush(el: XmlElement, fill: Fill): void {
  for (const child of el.children) {
    const tag = localName(child.tag);
    switch (tag) {
      case 'winBrush':
        parseSolidFill(child, fill);
        break;
      case 'gradation':
        parseGradientFill(child, fill);
        break;
      case 'imgBrush':
        parseImageFillElement(child, fill);
        break;
      case 'color':
        if (fill.gradient) {
          const val = getAttr(child, 'value');
          if (val) fill.gradient.colors.push(parseColorStr(val));
        }
        break;
      case 'img':
      case 'image':
        if (fill.image) {
          const ref = getAttr(child, 'binaryItemIDRef') ?? '';
          const num = ref.replace(/\D/g, '');
          fill.image.binDataId = parseInt(num, 10) || 0;
        }
        break;
    }
  }
}

function parseSolidFill(el: XmlElement, fill: Fill): void {
  fill.fillType = FillType.Solid;
  const solid: SolidFill = {
    backgroundColor: parseColorStr(getAttr(el, 'faceColor') ?? '#FFFFFF'),
    patternColor: parseColorStr(getAttr(el, 'hatchColor') ?? '#000000'),
    patternType: 0,
  };
  const alpha = getAttrFloat(el, 'alpha');
  if (alpha !== undefined) {
    fill.alpha = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
  }
  fill.solid = solid;
}

function parseGradientFill(el: XmlElement, fill: Fill): void {
  fill.fillType = FillType.Gradient;
  fill.gradient = {
    gradientType: getAttrInt(el, 'type') ?? 0,
    angle: getAttrInt(el, 'angle') ?? 0,
    centerX: getAttrInt(el, 'centerX') ?? 0,
    centerY: getAttrInt(el, 'centerY') ?? 0,
    blur: getAttrInt(el, 'blur') ?? 0,
    colors: [],
    positions: [],
  };
}

function parseImageFillElement(el: XmlElement, fill: Fill): void {
  fill.fillType = FillType.Image;
  fill.image = {
    fillMode: parseImageFillMode(getAttr(el, 'mode')),
    brightness: getAttrInt(el, 'bright') ?? 0,
    contrast: getAttrInt(el, 'contrast') ?? 0,
    effect: 0,
    binDataId: 0,
  };
  // img/image 자식에서 binaryItemIDRef
  for (const child of el.children) {
    const tag = localName(child.tag);
    if (tag === 'img' || tag === 'image') {
      const ref = getAttr(child, 'binaryItemIDRef') ?? '';
      const num = ref.replace(/\D/g, '');
      fill.image!.binDataId = parseInt(num, 10) || 0;
    }
  }
}

function parseImageFillMode(s: string | undefined): ImageFillMode {
  switch (s) {
    case 'TILE':
    case 'TILE_ALL':
      return ImageFillMode.TileAll;
    case 'TILE_HORZ_TOP': return ImageFillMode.TileHorzTop;
    case 'TILE_HORZ_BOTTOM': return ImageFillMode.TileHorzBottom;
    case 'TILE_VERT_LEFT': return ImageFillMode.TileVertLeft;
    case 'TILE_VERT_RIGHT': return ImageFillMode.TileVertRight;
    case 'CENTER': return ImageFillMode.Center;
    case 'CENTER_TOP': return ImageFillMode.CenterTop;
    case 'CENTER_BOTTOM': return ImageFillMode.CenterBottom;
    case 'FIT':
    case 'FIT_TO_SIZE':
    case 'STRETCH':
    case 'TOTAL':
      return ImageFillMode.FitToSize;
    case 'TOP_LEFT_ALIGN': return ImageFillMode.LeftTop;
    default: return ImageFillMode.TileAll;
  }
}

export function parseBorderLineType(s: string | undefined): BorderLineType {
  switch (s) {
    case 'NONE': return BorderLineType.None;
    case 'SOLID': return BorderLineType.Solid;
    case 'DASH': return BorderLineType.Dash;
    case 'DOT': return BorderLineType.Dot;
    case 'DASH_DOT': return BorderLineType.DashDot;
    case 'DASH_DOT_DOT': return BorderLineType.DashDotDot;
    case 'LONG_DASH': return BorderLineType.LongDash;
    case 'CIRCLE': return BorderLineType.Circle;
    case 'DOUBLE_SLIM':
    case 'DOUBLE':
      return BorderLineType.Double;
    case 'SLIM_THICK': return BorderLineType.ThinThickDouble;
    case 'THICK_SLIM': return BorderLineType.ThickThinDouble;
    case 'SLIM_THICK_SLIM': return BorderLineType.ThinThickThinTriple;
    case 'WAVE': return BorderLineType.Wave;
    case 'DOUBLE_WAVE': return BorderLineType.DoubleWave;
    default: return BorderLineType.Solid;
  }
}

// ─── TabDef ─────────────────────────────────────────────

function parseTabDef(el: XmlElement): TabDef {
  const td: TabDef = {
    attr: 0,
    tabs: [],
    autoTabLeft: getAttr(el, 'autoTabLeft') === '1',
    autoTabRight: getAttr(el, 'autoTabRight') === '1',
  };

  let inHwpUnitCharCase = false;
  let inDefault = false;
  let foundCase = false;
  const defaultTabs: TabItem[] = [];

  for (const child of el.children) {
    const tag = localName(child.tag);
    if (tag === 'tabItem') {
      // switch 바깥의 직접 tabItem
      td.tabs.push(parseTabItem(child));
    } else if (tag === 'switch') {
      for (const swChild of child.children) {
        const swTag = localName(swChild.tag);
        if (swTag === 'case') {
          const isHwpUnitChar = Object.values(swChild.attrs).some(v => v.includes('HwpUnitChar'));
          if (isHwpUnitChar) {
            for (const item of findElements(swChild, 'tabItem')) {
              const ti = parseTabItem(item);
              ti.position *= 2; // HwpUnitChar → 2x scale
              td.tabs.push(ti);
              foundCase = true;
            }
          }
        } else if (swTag === 'default') {
          for (const item of findElements(swChild, 'tabItem')) {
            defaultTabs.push(parseTabItem(item));
          }
        }
      }
    }
  }

  if (!foundCase && defaultTabs.length > 0) {
    td.tabs = defaultTabs;
  }

  return td;
}

function parseTabItem(el: XmlElement): TabItem {
  return {
    position: getAttrInt(el, 'pos') ?? 0,
    tabType: parseTabType(getAttr(el, 'type')),
    fillType: parseTabLeader(getAttr(el, 'leader')),
  };
}

function parseTabType(s: string | undefined): number {
  switch (s) {
    case 'LEFT': return 0;
    case 'RIGHT': return 1;
    case 'CENTER': return 2;
    case 'DECIMAL': return 3;
    default: return 0;
  }
}

function parseTabLeader(s: string | undefined): number {
  switch (s) {
    case 'NONE': return 0;
    case 'SOLID': return 1;
    case 'DOT': return 2;
    case 'DASH': return 3;
    case 'DASH_DOT': return 4;
    case 'DASH_DOT_DOT': return 5;
    case 'LONG_DASH': return 6;
    case 'CIRCLE': return 7;
    case 'DOUBLE_LINE': return 8;
    case 'THIN_THICK': return 9;
    case 'THICK_THIN': return 10;
    case 'TRIM': return 11;
    default: return 0;
  }
}

// ─── Numbering ──────────────────────────────────────────

function parseNumbering(el: XmlElement): Numbering {
  const num: Numbering = {
    heads: Array.from({ length: 7 }, (): NumberingHead => ({
      attr: 0,
      widthAdjust: 0,
      textDistance: 0,
      charShapeId: 0,
      numberFormat: 0,
    })),
    levelFormats: ['', '', '', '', '', '', ''],
    startNumber: getAttrInt(el, 'start') ?? 1,
    levelStartNumbers: [0, 0, 0, 0, 0, 0, 0],
  };

  for (const child of findElements(el, 'paraHead')) {
    const level = getAttrInt(child, 'level') ?? 0;
    if (level >= 1 && level <= 7) {
      const idx = level - 1;
      num.heads[idx].numberFormat = getAttrInt(child, 'numFormat') ?? 0;
      num.heads[idx].charShapeId = getAttrInt(child, 'charPrIDRef') ?? 0;
      num.levelFormats[idx] = getAttr(child, 'text') ?? '';
      const start = getAttrInt(child, 'start');
      if (start !== undefined) {
        num.levelStartNumbers[idx] = start;
      }
    }
  }

  return num;
}

// ─── Default constructors ───────────────────────────────

function defaultBorderLine(): BorderLine {
  return { lineType: BorderLineType.None, width: 0, color: 0 };
}

function defaultDiagonalLine(): DiagonalLine {
  return { diagonalType: 0, width: 0, color: 0 };
}

function defaultFill(): Fill {
  return {
    fillType: FillType.None,
    alpha: 255,
    solid: undefined,
    gradient: undefined,
    image: undefined,
  };
}
