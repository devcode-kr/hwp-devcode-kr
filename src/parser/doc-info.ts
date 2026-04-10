/**
 * DocInfo 스트림 파싱
 *
 * DocInfo 스트림에서 참조 테이블(스타일 객체 목록)을 구축한다.
 * BodyText의 각 요소가 ID(인덱스)로 이 테이블을 참조한다.
 */

import { ByteReader } from './byte-reader.js';
import { readAllRecords } from './record.js';
import {
  HWPTAG_DOCUMENT_PROPERTIES,
  HWPTAG_ID_MAPPINGS,
  HWPTAG_BIN_DATA,
  HWPTAG_FACE_NAME,
  HWPTAG_BORDER_FILL,
  HWPTAG_CHAR_SHAPE,
  HWPTAG_TAB_DEF,
  HWPTAG_NUMBERING,
  HWPTAG_BULLET,
  HWPTAG_PARA_SHAPE,
  HWPTAG_STYLE,
} from './tags.js';
import { HwpParseError } from './errors.js';
import { parseBinDataRecord } from './bin-data.js';
import type {
  DocInfo,
  DocProperties,
  BinData,
  Font,
  BorderFill,
  BorderLine,
  CharShape,
  ParaShape,
  TabDef,
  TabItem,
  Numbering,
  NumberingHead,
  Bullet,
  Style,
  Fill,
  SolidFill,
  GradientFill,
  ImageFill,
  DiagonalLine,
} from '../model/index.js';
import {
  Alignment,
  LineSpacingType,
  BorderLineType,
  FillType,
  ImageFillMode,
  UnderlineType,
  HeadType,
} from '../model/index.js';

/** ID 매핑 테이블 (각 타입별 개수) */
interface IdMappings {
  binDataCount: number;
  fontCounts: number[];
  borderFillCount: number;
  charShapeCount: number;
  tabDefCount: number;
  numberingCount: number;
  bulletCount: number;
  paraShapeCount: number;
  styleCount: number;
  memoShapeCount: number;
}

/**
 * DocInfo 스트림 파싱
 *
 * 압축 해제된 DocInfo 레코드 바이트를 파싱하여 DocInfo, DocProperties를 반환.
 */
export function parseDocInfo(data: Uint8Array): {
  docInfo: DocInfo;
  docProperties: DocProperties;
} {
  const records = readAllRecords(data);

  const docInfo: DocInfo = {
    binDataList: [],
    fontFaces: [[], [], [], [], [], [], []],
    borderFills: [],
    charShapes: [],
    tabDefs: [],
    numberings: [],
    bullets: [],
    paraShapes: [],
    styles: [],
  };

  let docProperties: DocProperties = {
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

  let idMappings: IdMappings = {
    binDataCount: 0,
    fontCounts: [0, 0, 0, 0, 0, 0, 0],
    borderFillCount: 0,
    charShapeCount: 0,
    tabDefCount: 0,
    numberingCount: 0,
    bulletCount: 0,
    paraShapeCount: 0,
    styleCount: 0,
    memoShapeCount: 0,
  };

  // FACE_NAME 언어 카테고리 추적
  let currentLang = 0;
  const langCountsConsumed = [0, 0, 0, 0, 0, 0, 0];

  for (const record of records) {
    switch (record.tagId) {
      case HWPTAG_DOCUMENT_PROPERTIES:
        docProperties = parseDocumentProperties(record.data);
        break;
      case HWPTAG_ID_MAPPINGS:
        idMappings = parseIdMappings(record.data);
        break;
      case HWPTAG_BIN_DATA:
        docInfo.binDataList.push(parseBinDataRecord(new ByteReader(record.data)));
        break;
      case HWPTAG_FACE_NAME: {
        const font = parseFaceName(record.data);
        // 현재 언어 카테고리 결정
        while (
          currentLang < 7 &&
          langCountsConsumed[currentLang] >= idMappings.fontCounts[currentLang]
        ) {
          currentLang++;
        }
        if (currentLang < 7) {
          docInfo.fontFaces[currentLang].push(font);
          langCountsConsumed[currentLang]++;
        }
        break;
      }
      case HWPTAG_BORDER_FILL:
        docInfo.borderFills.push(parseBorderFill(record.data));
        break;
      case HWPTAG_CHAR_SHAPE:
        docInfo.charShapes.push(parseCharShape(record.data));
        break;
      case HWPTAG_TAB_DEF:
        docInfo.tabDefs.push(parseTabDef(record.data));
        break;
      case HWPTAG_NUMBERING:
        docInfo.numberings.push(parseNumbering(record.data));
        break;
      case HWPTAG_BULLET:
        docInfo.bullets.push(parseBullet(record.data));
        break;
      case HWPTAG_PARA_SHAPE:
        docInfo.paraShapes.push(parseParaShape(record.data));
        break;
      case HWPTAG_STYLE:
        docInfo.styles.push(parseStyle(record.data));
        break;
      default:
        // 미지원 태그는 무시
        break;
    }
  }

  return { docInfo, docProperties };
}

// ============================================================
// 개별 레코드 파서
// ============================================================

function parseDocumentProperties(data: Uint8Array): DocProperties {
  const r = new ByteReader(data);
  return {
    sectionCount: r.readU16(),
    pageStartNum: r.readU16(),
    footnoteStartNum: r.readU16(),
    endnoteStartNum: r.readU16(),
    pictureStartNum: r.readU16(),
    tableStartNum: r.readU16(),
    equationStartNum: r.readU16(),
    caretListId: r.remaining() >= 4 ? r.readU32() : 0,
    caretParaId: r.remaining() >= 4 ? r.readU32() : 0,
    caretCharPos: r.remaining() >= 4 ? r.readU32() : 0,
  };
}

function parseIdMappings(data: Uint8Array): IdMappings {
  const r = new ByteReader(data);
  const m: IdMappings = {
    binDataCount: r.readU32(),
    fontCounts: [0, 0, 0, 0, 0, 0, 0],
    borderFillCount: 0,
    charShapeCount: 0,
    tabDefCount: 0,
    numberingCount: 0,
    bulletCount: 0,
    paraShapeCount: 0,
    styleCount: 0,
    memoShapeCount: 0,
  };
  for (let i = 0; i < 7; i++) {
    m.fontCounts[i] = r.readU32();
  }
  m.borderFillCount = r.readU32();
  m.charShapeCount = r.readU32();
  m.tabDefCount = r.readU32();
  m.numberingCount = r.readU32();
  m.bulletCount = r.readU32();
  m.paraShapeCount = r.readU32();
  m.styleCount = r.readU32();
  // MemoShape 개수 (5.0.2.x 이후, 없으면 0)
  m.memoShapeCount = r.remaining() >= 4 ? r.readU32() : 0;
  return m;
}

function parseFaceName(data: Uint8Array): Font {
  const r = new ByteReader(data);
  const attr = r.readU8();
  const name = r.readHwpString();

  const altName = attr & 0x80 ? r.readHwpString() : undefined;
  const defaultName = attr & 0x40 ? r.readHwpString() : undefined;

  return {
    name,
    altType: attr & 0x03,
    altName,
    defaultName,
  };
}

function parseBorderFill(data: Uint8Array): BorderFill {
  const r = new ByteReader(data);
  const attr = r.readU16();

  // 인터리브 형식: 좌, 우, 상, 하 × (종류 1바이트 + 굵기 1바이트 + 색상 4바이트)
  const borders: BorderLine[] = [];
  for (let i = 0; i < 4; i++) {
    const lineTypeVal = r.readU8();
    const width = r.readU8();
    const color = r.readColorRef();
    borders.push({
      lineType: toBorderLineType(lineTypeVal),
      width,
      color,
    });
  }

  // 대각선
  const diagonal: DiagonalLine = {
    diagonalType: r.readU8(),
    width: r.readU8(),
    color: r.readColorRef(),
  };

  // 채우기
  const fill = parseFill(r);

  return { attr, borders, diagonal, fill };
}

function toBorderLineType(val: number): BorderLineType {
  if (val >= 0 && val <= 17) return val as BorderLineType;
  return BorderLineType.Solid;
}

/**
 * 채우기(Fill) 파싱
 *
 * doc_info::parse_fill에서 포팅. SHAPE_COMPONENT에서도 재사용한다.
 */
export function parseFill(r: ByteReader): Fill {
  const fillTypeVal = r.readU32();

  const fill: Fill = {
    fillType: FillType.None,
    solid: undefined,
    gradient: undefined,
    image: undefined,
    alpha: 0,
  };

  if (fillTypeVal === 0) {
    // 채우기 없음: 4바이트 추가 skip
    if (r.remaining() >= 4) r.skip(4);
    return fill;
  }

  // bit 0: 단색 채우기
  if (fillTypeVal & 0x01) {
    fill.fillType = FillType.Solid;
    fill.solid = {
      backgroundColor: r.readColorRef(),
      patternColor: r.readColorRef(),
      patternType: r.readI32(),
    };
  }

  // bit 2: 그라데이션 채우기
  if (fillTypeVal & 0x04) {
    fill.fillType = FillType.Gradient;
    const gradientType = r.readU8();
    const angle = r.readU32();
    const centerX = r.readU32();
    const centerY = r.readU32();
    const blur = r.readU32();
    const count = Math.min(r.readU32(), 64);

    const positions: number[] = [];
    if (count > 2) {
      for (let i = 0; i < count; i++) {
        positions.push(r.readI32());
      }
    }

    const colors: number[] = [];
    for (let i = 0; i < count; i++) {
      colors.push(r.readColorRef());
    }

    fill.gradient = {
      gradientType,
      angle,
      centerX,
      centerY,
      blur,
      colors,
      positions,
    };
  }

  // bit 1: 이미지 채우기
  if (fillTypeVal & 0x02) {
    fill.fillType = FillType.Image;
    const modeVal = r.readU8();
    fill.image = {
      fillMode: toImageFillMode(modeVal),
      brightness: r.readI8(),
      contrast: r.readI8(),
      effect: r.readU8(),
      binDataId: r.readU16(),
    };
  }

  // 추가 속성
  const additionalSize = r.remaining() >= 4 ? r.readU32() : 0;
  if (additionalSize > 0) {
    if (fillTypeVal & 0x04) {
      // 그라데이션 번짐 정도 중심
      if (r.remaining() >= 1) r.readU8();
    } else {
      if (r.remaining() >= additionalSize) r.skip(additionalSize);
    }
  }

  // 채우기 투명도 (alpha)
  if (fillTypeVal & 0x01) {
    if (r.remaining() >= 1) fill.alpha = r.readU8();
  }
  if (fillTypeVal & 0x04) {
    if (r.remaining() >= 1) {
      const a = r.readU8();
      if (fill.alpha === 0) fill.alpha = a;
    }
  }
  if (fillTypeVal & 0x02) {
    if (r.remaining() >= 1) {
      const a = r.readU8();
      if (fill.alpha === 0) fill.alpha = a;
    }
  }

  return fill;
}

function toImageFillMode(val: number): ImageFillMode {
  if (val >= 0 && val <= 15) return val as ImageFillMode;
  return ImageFillMode.TileAll;
}

function parseCharShape(data: Uint8Array): CharShape {
  const r = new ByteReader(data);

  // 폰트 ID (7개 언어)
  const fontIds: number[] = [];
  for (let i = 0; i < 7; i++) fontIds.push(r.readU16());

  // 장평 (7개 언어)
  const ratios: number[] = [];
  for (let i = 0; i < 7; i++) ratios.push(r.readU8());

  // 자간 (7개 언어)
  const spacings: number[] = [];
  for (let i = 0; i < 7; i++) spacings.push(r.readI8());

  // 상대 크기 (7개 언어)
  const relativeSizes: number[] = [];
  for (let i = 0; i < 7; i++) relativeSizes.push(r.readU8());

  // 글자 위치 (7개 언어)
  const charOffsets: number[] = [];
  for (let i = 0; i < 7; i++) charOffsets.push(r.readI8());

  const baseSize = r.readI32();
  const attr = r.readU32();

  // 그림자 간격 (i8 x 2)
  const shadowOffsetX = r.readI8();
  const shadowOffsetY = r.readI8();

  const textColor = r.readColorRef();
  const underlineColor = r.readColorRef();
  const shadeColor = r.readColorRef();
  const shadowColor = r.readColorRef();

  // 5.0.2.1 이후: 글자 테두리/배경 ID
  const borderFillId = r.remaining() >= 2 ? r.readU16() : 0;

  // 5.0.3.0 이후: 취소선 색
  const strikeColor = r.remaining() >= 4 ? r.readColorRef() : 0;

  // 속성 비트 해석
  const italic = (attr & 0x01) !== 0;
  const bold = (attr & 0x02) !== 0;

  let underlineType: UnderlineType;
  switch ((attr >> 2) & 0x03) {
    case 1:
      underlineType = UnderlineType.Bottom;
      break;
    case 3:
      underlineType = UnderlineType.Top;
      break;
    default:
      underlineType = UnderlineType.None;
      break;
  }

  const outlineType = ((attr >> 8) & 0x07);
  const shadowType = ((attr >> 11) & 0x03);
  const emboss = (attr & (1 << 13)) !== 0;
  const engrave = (attr & (1 << 14)) !== 0;
  const superscript = (attr & (1 << 15)) !== 0;
  const subscript = (attr & (1 << 16)) !== 0;
  const strikethroughBits = (attr >> 18) & 0x07;
  const strikethrough = strikethroughBits > 1;
  const underlineShape = ((attr >> 4) & 0x0f);
  const emphasisDot = ((attr >> 21) & 0x0f);
  const strikeShape = ((attr >> 26) & 0x0f);
  const kerning = (attr & (1 << 30)) !== 0;

  return {
    fontIds,
    ratios,
    spacings,
    relativeSizes,
    charOffsets,
    baseSize,
    attr,
    italic,
    bold,
    underlineType,
    outlineType,
    shadowType,
    shadowOffsetX,
    shadowOffsetY,
    textColor,
    underlineColor,
    shadeColor,
    shadowColor,
    borderFillId,
    strikeColor,
    strikethrough,
    subscript,
    superscript,
    emboss,
    engrave,
    emphasisDot,
    underlineShape,
    strikeShape,
    kerning,
  };
}

function parseTabDef(data: Uint8Array): TabDef {
  const r = new ByteReader(data);
  const attr = r.readU32();
  const tabCount = r.readU32();

  const tabs: TabItem[] = [];
  for (let i = 0; i < tabCount; i++) {
    if (r.remaining() < 8) break;
    tabs.push({
      position: r.readU32(),
      tabType: r.readU8(),
      fillType: r.readU8(),
    });
    r.skip(2); // 예약
  }

  return {
    attr,
    tabs,
    autoTabLeft: (attr & 0x01) !== 0,
    autoTabRight: (attr & 0x02) !== 0,
  };
}

function parseParaShape(data: Uint8Array): ParaShape {
  const r = new ByteReader(data);
  const attr1 = r.readU32();
  const marginLeft = r.readI32();
  const marginRight = r.readI32();
  const indent = r.readI32();
  const spacingBefore = r.readI32();
  const spacingAfter = r.readI32();
  const lineSpacing = r.readI32();

  // attr1에서 줄간격/정렬 타입 추출
  let lineSpacingType: LineSpacingType;
  switch (attr1 & 0x03) {
    case 1:
      lineSpacingType = LineSpacingType.Fixed;
      break;
    case 2:
      lineSpacingType = LineSpacingType.SpaceOnly;
      break;
    case 3:
      lineSpacingType = LineSpacingType.Minimum;
      break;
    default:
      lineSpacingType = LineSpacingType.Percent;
      break;
  }

  let alignment: Alignment;
  switch ((attr1 >> 2) & 0x07) {
    case 1:
      alignment = Alignment.Left;
      break;
    case 2:
      alignment = Alignment.Right;
      break;
    case 3:
      alignment = Alignment.Center;
      break;
    case 4:
      alignment = Alignment.Distribute;
      break;
    case 5:
      alignment = Alignment.Split;
      break;
    default:
      alignment = Alignment.Justify;
      break;
  }

  const tabDefId = r.readU16();
  const numberingId = r.readU16();
  const borderFillId = r.readU16();

  const borderSpacing: number[] = [];
  for (let i = 0; i < 4; i++) borderSpacing.push(r.readI16());

  const attr2 = r.remaining() >= 4 ? r.readU32() : 0;
  const attr3 = r.remaining() >= 4 ? r.readU32() : 0;
  const lineSpacingV2 = r.remaining() >= 4 ? r.readU32() : 0;

  let headType: HeadType;
  switch ((attr1 >> 23) & 0x03) {
    case 1:
      headType = HeadType.Outline;
      break;
    case 2:
      headType = HeadType.Number;
      break;
    case 3:
      headType = HeadType.Bullet;
      break;
    default:
      headType = HeadType.None;
      break;
  }
  const paraLevel = (attr1 >> 25) & 0x07;

  return {
    attr1,
    marginLeft,
    marginRight,
    indent,
    spacingBefore,
    spacingAfter,
    lineSpacing,
    alignment,
    lineSpacingType,
    tabDefId,
    numberingId,
    borderFillId,
    borderSpacing,
    attr2,
    attr3,
    lineSpacingV2,
    headType,
    paraLevel,
  };
}

function parseNumbering(data: Uint8Array): Numbering {
  const r = new ByteReader(data);

  const heads: NumberingHead[] = [];
  const levelFormats: string[] = [];

  for (let level = 0; level < 7; level++) {
    // 문단 머리 정보 (12바이트)
    const attr = r.readU32();
    const widthAdjust = r.readI16();
    const textDistance = r.readI16();
    const charShapeId = r.readU32();
    const numberFormat = ((attr >> 5) & 0x0f);

    heads.push({ attr, widthAdjust, textDistance, charShapeId, numberFormat });

    // 번호 형식 문자열
    const formatLen = r.readU16();
    if (formatLen > 0) {
      levelFormats.push(r.readUtf16String(formatLen));
    } else {
      levelFormats.push('');
    }
  }

  const startNumber = r.remaining() >= 2 ? r.readU16() : 1;

  // 수준별 시작번호 (5.0.2.5 이상)
  const levelStartNumbers: number[] = [];
  for (let i = 0; i < 7; i++) {
    levelStartNumbers.push(r.remaining() >= 4 ? r.readU32() : 1);
  }

  return { heads, levelFormats, startNumber, levelStartNumbers };
}

function parseBullet(data: Uint8Array): Bullet {
  const r = new ByteReader(data);

  // 문단 머리 정보 (12바이트)
  const attr = r.readU32();
  const widthAdjust = r.readI16();
  const textDistance = r.readI16();
  const _charShapeId = r.readU32();

  // 글머리표 문자 (WCHAR)
  const bulletCharU16 = r.remaining() >= 2 ? r.readU16() : 0x2022;
  const bulletChar = String.fromCharCode(bulletCharU16);

  // 이미지 글머리표 여부
  const imageBullet = r.remaining() >= 4 ? r.readI32() : 0;

  // 이미지 글머리 데이터 (4바이트)
  const imageData: number[] = [];
  for (let i = 0; i < 4; i++) {
    imageData.push(r.remaining() >= 1 ? r.readU8() : 0);
  }

  // 체크 글머리표 문자
  const checkCharU16 = r.remaining() >= 2 ? r.readU16() : 0;
  const checkBulletChar = String.fromCharCode(checkCharU16);

  return {
    attr,
    widthAdjust,
    textDistance,
    bulletChar,
    imageBullet,
    imageData,
    checkBulletChar,
  };
}

function parseStyle(data: Uint8Array): Style {
  const r = new ByteReader(data);

  const localName = r.readHwpString();
  const englishName = r.readHwpString();
  const styleType = r.readU8();
  const nextStyleId = r.readU8();
  const paraShapeId = r.readU16();
  const charShapeId = r.readU16();

  return { localName, englishName, styleType, nextStyleId, paraShapeId, charShapeId };
}
