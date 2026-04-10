/**
 * 그리기 개체 파싱 (도형, 그림)
 *
 * GSO(General Shape Object) 컨트롤과 관련 서브타입을 파싱한다.
 */

import { ByteReader } from '../byte-reader.js';
import type { Record } from '../record.js';
import {
  HWPTAG_SHAPE_COMPONENT,
  HWPTAG_SHAPE_COMPONENT_LINE,
  HWPTAG_SHAPE_COMPONENT_RECTANGLE,
  HWPTAG_SHAPE_COMPONENT_ELLIPSE,
  HWPTAG_SHAPE_COMPONENT_ARC,
  HWPTAG_SHAPE_COMPONENT_POLYGON,
  HWPTAG_SHAPE_COMPONENT_CURVE,
  HWPTAG_SHAPE_COMPONENT_PICTURE,
  HWPTAG_SHAPE_COMPONENT_CONTAINER,
  HWPTAG_LIST_HEADER,
  SHAPE_CONNECTOR_ID,
} from '../tags.js';
import { parseFill } from '../doc-info.js';
import { parseParagraphList } from '../body-text.js';
import { parseCaptionRecords } from '../control.js';
import type {
  Control,
  CommonObjAttr,
  ShapeComponentAttr,
  DrawingObjAttr,
  LineShape,
  RectangleShape,
  EllipseShape,
  ArcShape,
  PolygonShape,
  CurveShape,
  GroupShape,
  ShapeObject,
  Picture,
  TextBox,
  Caption,
  Fill,
  ShapeBorderLine,
  Point,
} from '../../model/index.js';
import {
  VertRelTo,
  VertAlign,
  HorzRelTo,
  HorzAlign,
  SizeCriterion,
  TextWrap,
  VerticalAlign,
  ImageEffect,
} from '../../model/index.js';

// ============================================================
// 그리기 개체 ('gso ')
// ============================================================

/**
 * 그리기 개체 컨트롤 파싱
 */
export function parseGsoControl(
  ctrlData: Uint8Array,
  childRecords: Record[],
): Control {
  const common = parseCommonObjAttr(ctrlData);

  let drawing: DrawingObjAttr = createDefaultDrawingObjAttr();
  let shapeTagId: number | undefined;
  let shapeTagData: Uint8Array = new Uint8Array(0);
  let isContainer = false;
  let shapeComponentParsed = false;

  const baseLevel = childRecords.length > 0 ? childRecords[0].level : 0;

  // 그룹 컨테이너 사전 감지
  const hasContainerTag = childRecords.some(
    r => r.tagId === HWPTAG_SHAPE_COMPONENT_CONTAINER,
  );
  if (hasContainerTag) {
    isContainer = true;
  } else {
    const scIdx = childRecords.findIndex(
      r => r.tagId === HWPTAG_SHAPE_COMPONENT,
    );
    if (scIdx >= 0) {
      const scLevel = childRecords[scIdx].level;
      const hasChildSc = childRecords
        .slice(scIdx + 1)
        .some(
          r =>
            r.tagId === HWPTAG_SHAPE_COMPONENT && r.level === scLevel + 1,
        );
      if (hasChildSc) isContainer = true;
    }
  }

  // SHAPE_COMPONENT 인덱스 (캡션/텍스트박스 구분에 필요)
  const shapeCompIdx = childRecords.findIndex(
    r =>
      r.tagId === HWPTAG_SHAPE_COMPONENT ||
      r.tagId === HWPTAG_SHAPE_COMPONENT_CONTAINER,
  );

  for (const record of childRecords) {
    if (
      record.tagId === HWPTAG_SHAPE_COMPONENT &&
      !shapeComponentParsed
    ) {
      shapeComponentParsed = true;
      const parsed = parseShapeComponentFull(record.data);
      drawing.shapeAttr = parsed.attr;
      drawing.borderLine = parsed.border;
      drawing.fill = parsed.fill;
      drawing.shadowType = parsed.shadowType;
      drawing.shadowColor = parsed.shadowColor;
      drawing.shadowOffsetX = parsed.shadowOffsetX;
      drawing.shadowOffsetY = parsed.shadowOffsetY;
      drawing.instId = parsed.instId;
      drawing.shadowAlpha = parsed.shadowAlpha;
    } else if (
      record.tagId === HWPTAG_SHAPE_COMPONENT_CONTAINER &&
      !shapeComponentParsed
    ) {
      shapeComponentParsed = true;
      isContainer = true;
      const parsed = parseShapeComponentFull(record.data);
      drawing.shapeAttr = parsed.attr;
    } else if (
      [
        HWPTAG_SHAPE_COMPONENT_LINE,
        HWPTAG_SHAPE_COMPONENT_RECTANGLE,
        HWPTAG_SHAPE_COMPONENT_ELLIPSE,
        HWPTAG_SHAPE_COMPONENT_ARC,
        HWPTAG_SHAPE_COMPONENT_POLYGON,
        HWPTAG_SHAPE_COMPONENT_CURVE,
        HWPTAG_SHAPE_COMPONENT_PICTURE,
      ].includes(record.tagId) &&
      record.level <= baseLevel + 1
    ) {
      shapeTagId = record.tagId;
      shapeTagData = record.data;
    }
  }

  // 캡션 파싱: SHAPE_COMPONENT 앞의 LIST_HEADER
  let caption: Caption | undefined;
  if (shapeCompIdx >= 0) {
    const captionStart = childRecords
      .slice(0, shapeCompIdx)
      .findIndex(r => r.tagId === HWPTAG_LIST_HEADER);
    if (captionStart >= 0) {
      const captionRecords = childRecords.slice(captionStart, shapeCompIdx);
      if (captionRecords.length > 0) {
        caption = parseCaptionRecords(captionRecords);
      }
    }
  }

  // 텍스트박스 LIST_HEADER + 문단 수집: SHAPE_COMPONENT 이후
  const afterShapeComp = shapeCompIdx >= 0 ? shapeCompIdx + 1 : 0;
  let listStarted = false;
  let listHeaderData: Uint8Array | undefined;
  const listRecords: Record[] = [];
  for (const record of childRecords.slice(afterShapeComp)) {
    if (!listStarted && record.tagId === HWPTAG_LIST_HEADER) {
      listStarted = true;
      listHeaderData = record.data;
      continue;
    }
    if (listStarted) {
      listRecords.push(record);
    }
  }

  if (listRecords.length > 0) {
    const paragraphs = parseParagraphList(listRecords);
    if (paragraphs.length > 0) {
      const textBox = parseTextBoxFromListHeader(listHeaderData, paragraphs);
      drawing.textBox = textBox;
    }
  }

  drawing.caption = caption;

  // 그림 개체
  if (shapeTagId === HWPTAG_SHAPE_COMPONENT_PICTURE) {
    const picture = parsePicture(common, drawing.shapeAttr, shapeTagData);
    picture.caption = drawing.caption;
    return { kind: 'picture', data: picture };
  }

  // 묶음 개체 (Group/Container)
  if (isContainer) {
    const group: GroupShape = {
      common,
      shapeAttr: drawing.shapeAttr,
      children: parseContainerChildren(childRecords),
      caption: drawing.caption,
    };
    return { kind: 'shape', data: { kind: 'group', data: group } };
  }

  // 일반 도형
  switch (shapeTagId) {
    case HWPTAG_SHAPE_COMPONENT_LINE: {
      const line: LineShape = {
        common,
        drawing,
        start: { x: 0, y: 0 },
        end: { x: 0, y: 0 },
        startedRightOrBottom: false,
        connector: undefined,
      };
      const isConnector = drawing.shapeAttr.ctrlId === SHAPE_CONNECTOR_ID;
      parseLineShapeData(shapeTagData, line, isConnector);
      return { kind: 'shape', data: { kind: 'line', data: line } };
    }
    case HWPTAG_SHAPE_COMPONENT_RECTANGLE: {
      const rect: RectangleShape = {
        common,
        drawing,
        roundRate: 0,
        xCoords: [0, 0, 0, 0],
        yCoords: [0, 0, 0, 0],
      };
      parseRectShapeData(shapeTagData, rect);
      return { kind: 'shape', data: { kind: 'rectangle', data: rect } };
    }
    case HWPTAG_SHAPE_COMPONENT_ELLIPSE: {
      const ellipse: EllipseShape = {
        common,
        drawing,
        attr: 0,
        center: { x: 0, y: 0 },
        axis1: { x: 0, y: 0 },
        axis2: { x: 0, y: 0 },
        start1: { x: 0, y: 0 },
        end1: { x: 0, y: 0 },
        start2: { x: 0, y: 0 },
        end2: { x: 0, y: 0 },
      };
      parseEllipseShapeData(shapeTagData, ellipse);
      return { kind: 'shape', data: { kind: 'ellipse', data: ellipse } };
    }
    case HWPTAG_SHAPE_COMPONENT_ARC: {
      const arc: ArcShape = {
        common,
        drawing,
        arcType: 0,
        center: { x: 0, y: 0 },
        axis1: { x: 0, y: 0 },
        axis2: { x: 0, y: 0 },
      };
      parseArcShapeData(shapeTagData, arc);
      return { kind: 'shape', data: { kind: 'arc', data: arc } };
    }
    case HWPTAG_SHAPE_COMPONENT_POLYGON: {
      const poly: PolygonShape = { common, drawing, points: [] };
      parsePolygonShapeData(shapeTagData, poly);
      return { kind: 'shape', data: { kind: 'polygon', data: poly } };
    }
    case HWPTAG_SHAPE_COMPONENT_CURVE: {
      const curve: CurveShape = { common, drawing, points: [], segmentTypes: [] };
      parseCurveShapeData(shapeTagData, curve);
      return { kind: 'shape', data: { kind: 'curve', data: curve } };
    }
    default: {
      // 알 수 없는 도형 → 사각형으로 대체
      const rect: RectangleShape = {
        common,
        drawing,
        roundRate: 0,
        xCoords: [0, 0, 0, 0],
        yCoords: [0, 0, 0, 0],
      };
      return { kind: 'shape', data: { kind: 'rectangle', data: rect } };
    }
  }
}

// ============================================================
// 공통 개체 속성 파싱
// ============================================================

/**
 * CTRL_HEADER 데이터에서 공통 개체 속성 파싱
 */
export function parseCommonObjAttr(ctrlData: Uint8Array): CommonObjAttr {
  const r = new ByteReader(ctrlData);

  const attr = r.readU32();
  const treatAsChar = (attr & 0x01) !== 0;

  let vertRelTo: VertRelTo;
  switch ((attr >> 3) & 0x03) {
    case 1: vertRelTo = VertRelTo.Page; break;
    case 2: vertRelTo = VertRelTo.Para; break;
    default: vertRelTo = VertRelTo.Paper; break;
  }

  let vertAlign: VertAlign;
  switch ((attr >> 5) & 0x07) {
    case 1: vertAlign = VertAlign.Center; break;
    case 2: vertAlign = VertAlign.Bottom; break;
    case 3: vertAlign = VertAlign.Inside; break;
    case 4: vertAlign = VertAlign.Outside; break;
    default: vertAlign = VertAlign.Top; break;
  }

  let horzRelTo: HorzRelTo;
  switch ((attr >> 8) & 0x03) {
    case 1: horzRelTo = HorzRelTo.Page; break;
    case 2: horzRelTo = HorzRelTo.Column; break;
    case 3: horzRelTo = HorzRelTo.Para; break;
    default: horzRelTo = HorzRelTo.Paper; break;
  }

  let horzAlign: HorzAlign;
  switch ((attr >> 10) & 0x07) {
    case 1: horzAlign = HorzAlign.Center; break;
    case 2: horzAlign = HorzAlign.Right; break;
    case 3: horzAlign = HorzAlign.Inside; break;
    case 4: horzAlign = HorzAlign.Outside; break;
    default: horzAlign = HorzAlign.Left; break;
  }

  let widthCriterion: SizeCriterion;
  switch ((attr >> 15) & 0x07) {
    case 0: widthCriterion = SizeCriterion.Paper; break;
    case 1: widthCriterion = SizeCriterion.Page; break;
    case 2: widthCriterion = SizeCriterion.Column; break;
    case 3: widthCriterion = SizeCriterion.Para; break;
    default: widthCriterion = SizeCriterion.Absolute; break;
  }

  let heightCriterion: SizeCriterion;
  switch ((attr >> 18) & 0x03) {
    case 0: heightCriterion = SizeCriterion.Paper; break;
    case 1: heightCriterion = SizeCriterion.Page; break;
    default: heightCriterion = SizeCriterion.Absolute; break;
  }

  let textWrap: TextWrap;
  switch ((attr >> 21) & 0x07) {
    case 1: textWrap = TextWrap.TopAndBottom; break;
    case 2: textWrap = TextWrap.BehindText; break;
    case 3: textWrap = TextWrap.InFrontOfText; break;
    default: textWrap = TextWrap.Square; break;
  }

  const verticalOffset = r.readU32();
  const horizontalOffset = r.readU32();
  const width = r.readU32();
  const height = r.readU32();
  const zOrder = r.readI32();

  const margin = {
    left: r.readI16(),
    right: r.readI16(),
    top: r.readI16(),
    bottom: r.readI16(),
  };

  const instanceId = r.readU32();

  const preventPageBreak = r.remaining() >= 4 ? r.readI32() : 0;
  const description = r.remaining() >= 2 ? r.readHwpString() : '';

  return {
    ctrlId: 0,
    attr,
    verticalOffset,
    horizontalOffset,
    width,
    height,
    zOrder,
    margin,
    instanceId,
    preventPageBreak,
    treatAsChar,
    vertRelTo,
    vertAlign,
    horzRelTo,
    horzAlign,
    textWrap,
    widthCriterion,
    heightCriterion,
    description,
  };
}

// ============================================================
// SHAPE_COMPONENT 파싱
// ============================================================

interface ShapeComponentParsed {
  attr: ShapeComponentAttr;
  border: ShapeBorderLine;
  fill: Fill;
  shadowType: number;
  shadowColor: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  instId: number;
  shadowAlpha: number;
}

function parseShapeComponentFull(data: Uint8Array): ShapeComponentParsed {
  // 컨트롤 ID 건너뛰기: GenShapeObject이면 ID 2회, group child이면 1회
  const isTwoCtrlId =
    data.length >= 8 &&
    data[0] === data[4] &&
    data[1] === data[5] &&
    data[2] === data[6] &&
    data[3] === data[7];
  const idOffset = isTwoCtrlId ? 8 : 4;

  if (data.length < idOffset) {
    return {
      attr: createDefaultShapeComponentAttr(),
      border: { color: 0, width: 0, attr: 0, outlineStyle: 0 },
      fill: { fillType: 0, solid: undefined, gradient: undefined, image: undefined, alpha: 0 },
      shadowType: 0,
      shadowColor: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      instId: 0,
      shadowAlpha: 0,
    };
  }

  const ctrlId =
    data.length >= 4
      ? new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(
          0,
          true,
        )
      : 0;

  const r = new ByteReader(data.subarray(idOffset));

  const attr: ShapeComponentAttr = {
    ctrlId,
    isTwoCtrlId,
    offsetX: r.readI32(),
    offsetY: r.readI32(),
    groupLevel: r.readU16(),
    localFileVersion: r.readU16(),
    originalWidth: r.readU32(),
    originalHeight: r.readU32(),
    currentWidth: r.readU32(),
    currentHeight: r.readU32(),
    flip: 0,
    horzFlip: false,
    vertFlip: false,
    rotationAngle: 0,
    rotationCenter: { x: 0, y: 0 },
    renderTx: 0,
    renderTy: 0,
    renderSx: 0,
    renderSy: 0,
    renderB: 0,
    renderC: 0,
  };

  const flip = r.readU32();
  attr.flip = flip;
  attr.horzFlip = (flip & 0x01) !== 0;
  attr.vertFlip = (flip & 0x02) !== 0;

  attr.rotationAngle = r.readI16();
  attr.rotationCenter = { x: r.readI32(), y: r.readI32() };

  // 렌더링 행렬 파싱
  const cnt = r.readU16();
  // 아핀 변환 읽기
  function readMatrix(): number[] {
    const m: number[] = [];
    for (let i = 0; i < 6; i++) {
      const bytes = r.readBytes(8);
      const view = new DataView(
        bytes.buffer,
        bytes.byteOffset,
        bytes.byteLength,
      );
      m.push(bytes.length === 8 ? view.getFloat64(0, true) : 0);
    }
    return m;
  }
  function compose(a: number[], b: number[]): number[] {
    return [
      a[0] * b[0] + a[1] * b[3],
      a[0] * b[1] + a[1] * b[4],
      a[0] * b[2] + a[1] * b[5] + a[2],
      a[3] * b[0] + a[4] * b[3],
      a[3] * b[1] + a[4] * b[4],
      a[3] * b[2] + a[4] * b[5] + a[5],
    ];
  }

  const translation = readMatrix();
  let result = translation;
  for (let i = 0; i < cnt; i++) {
    const scale = readMatrix();
    const rotation = readMatrix();
    result = compose(result, rotation);
    result = compose(result, scale);
  }
  attr.renderSx = result[0];
  attr.renderB = result[1];
  attr.renderTx = result[2];
  attr.renderC = result[3];
  attr.renderSy = result[4];
  attr.renderTy = result[5];

  // 테두리 선 정보 (13바이트)
  const border: ShapeBorderLine = { color: 0, width: 0, attr: 0, outlineStyle: 0 };
  if (r.remaining() >= 13) {
    border.color = r.readColorRef();
    border.width = r.readI32();
    border.attr = r.readU32();
    border.outlineStyle = r.readU8();
  }

  // 채우기 정보
  const fill =
    r.remaining() >= 4
      ? parseFill(r)
      : {
          fillType: 0,
          solid: undefined,
          gradient: undefined,
          image: undefined,
          alpha: 0,
        };

  // 그림자 정보
  let shadowType = 0;
  let shadowColor = 0;
  let shadowOffsetX = 0;
  let shadowOffsetY = 0;
  if (r.remaining() >= 16) {
    shadowType = r.readU32();
    shadowColor = r.readU32();
    shadowOffsetX = r.readI32();
    shadowOffsetY = r.readI32();
  }

  // 인스턴스 ID + 예약 + 그림자 투명도
  const instId = r.remaining() >= 4 ? r.readU32() : 0;
  if (r.remaining() >= 1) r.readU8(); // 예약
  const shadowAlpha = r.remaining() >= 1 ? r.readU8() : 0;

  return {
    attr,
    border,
    fill,
    shadowType,
    shadowColor,
    shadowOffsetX,
    shadowOffsetY,
    instId,
    shadowAlpha,
  };
}

// ============================================================
// 묶음 개체(Container)의 자식 도형 파싱
// ============================================================

function parseContainerChildren(childRecords: Record[]): ShapeObject[] {
  const children: ShapeObject[] = [];

  const containerIdx = childRecords.findIndex(
    r => r.tagId === HWPTAG_SHAPE_COMPONENT_CONTAINER,
  );
  const firstScIdx = childRecords.findIndex(
    r => r.tagId === HWPTAG_SHAPE_COMPONENT,
  );

  let start: number;
  if (containerIdx >= 0) {
    start = containerIdx + 1;
  } else if (firstScIdx >= 0) {
    start = firstScIdx + 1;
  } else {
    return children;
  }

  const records = childRecords.slice(start);

  const parentLevel =
    firstScIdx >= 0
      ? childRecords[firstScIdx].level
      : childRecords.length > 0
        ? childRecords[0].level
        : 0;
  const childLevel = parentLevel + 1;
  const compIndices: number[] = [];
  for (let i = 0; i < records.length; i++) {
    if (
      records[i].tagId === HWPTAG_SHAPE_COMPONENT &&
      records[i].level === childLevel
    ) {
      compIndices.push(i);
    }
  }

  for (let ci = 0; ci < compIndices.length; ci++) {
    const compStart = compIndices[ci];
    const compEnd =
      ci + 1 < compIndices.length ? compIndices[ci + 1] : records.length;

    const childSlice = records.slice(compStart, compEnd);
    if (childSlice.length === 0) continue;

    const parsed = parseShapeComponentFull(childSlice[0].data);
    const childDrawing: DrawingObjAttr = {
      shapeAttr: parsed.attr,
      borderLine: parsed.border,
      fill: parsed.fill,
      shadowType: parsed.shadowType,
      shadowColor: parsed.shadowColor,
      shadowOffsetX: parsed.shadowOffsetX,
      shadowOffsetY: parsed.shadowOffsetY,
      instId: parsed.instId,
      shadowAlpha: parsed.shadowAlpha,
      textBox: undefined,
      caption: undefined,
    };

    // 도형 태그 찾기
    const directChildLevel = childSlice[0].level + 1;
    let sTagId: number | undefined;
    let sTagData: Uint8Array = new Uint8Array(0);
    for (const record of childSlice.slice(1)) {
      if (record.level !== directChildLevel) continue;
      if (
        [
          HWPTAG_SHAPE_COMPONENT_LINE,
          HWPTAG_SHAPE_COMPONENT_RECTANGLE,
          HWPTAG_SHAPE_COMPONENT_ELLIPSE,
          HWPTAG_SHAPE_COMPONENT_ARC,
          HWPTAG_SHAPE_COMPONENT_POLYGON,
          HWPTAG_SHAPE_COMPONENT_CURVE,
          HWPTAG_SHAPE_COMPONENT_PICTURE,
        ].includes(record.tagId)
      ) {
        sTagId = record.tagId;
        sTagData = record.data;
        break;
      }
    }

    // 텍스트박스 LIST_HEADER + 문단 수집
    let lhStarted = false;
    let lhData: Uint8Array | undefined;
    const lhRecords: Record[] = [];
    for (const record of childSlice.slice(1)) {
      if (record.tagId === HWPTAG_LIST_HEADER && !lhStarted) {
        lhStarted = true;
        lhData = record.data;
        continue;
      }
      if (lhStarted) {
        lhRecords.push(record);
      }
    }
    if (lhRecords.length > 0) {
      const paragraphs = parseParagraphList(lhRecords);
      if (paragraphs.length > 0) {
        childDrawing.textBox = parseTextBoxFromListHeader(lhData, paragraphs);
      }
    }

    // 중첩 Group 감지
    const hasNestedShapes =
      sTagId === undefined &&
      childSlice.length > 1 &&
      childSlice
        .slice(1)
        .some(
          r =>
            r.tagId === HWPTAG_SHAPE_COMPONENT &&
            r.level > childSlice[0].level,
        );
    const hasContainerTag2 = childSlice
      .slice(1)
      .some(r => r.tagId === HWPTAG_SHAPE_COMPONENT_CONTAINER);
    if (hasContainerTag2 || hasNestedShapes) {
      const group: GroupShape = {
        common: createDefaultCommonObjAttr(),
        shapeAttr: childDrawing.shapeAttr,
        children: parseContainerChildren(childSlice),
        caption: undefined,
      };
      children.push({ kind: 'group', data: group });
      continue;
    }

    // 도형 생성
    const defaultCommon = createDefaultCommonObjAttr();
    switch (sTagId) {
      case HWPTAG_SHAPE_COMPONENT_LINE: {
        const line: LineShape = {
          common: defaultCommon,
          drawing: childDrawing,
          start: { x: 0, y: 0 },
          end: { x: 0, y: 0 },
          startedRightOrBottom: false,
          connector: undefined,
        };
        const isConn = childDrawing.shapeAttr.ctrlId === SHAPE_CONNECTOR_ID;
        parseLineShapeData(sTagData, line, isConn);
        children.push({ kind: 'line', data: line });
        break;
      }
      case HWPTAG_SHAPE_COMPONENT_RECTANGLE: {
        const rect: RectangleShape = {
          common: defaultCommon,
          drawing: childDrawing,
          roundRate: 0,
          xCoords: [0, 0, 0, 0],
          yCoords: [0, 0, 0, 0],
        };
        parseRectShapeData(sTagData, rect);
        children.push({ kind: 'rectangle', data: rect });
        break;
      }
      case HWPTAG_SHAPE_COMPONENT_ELLIPSE: {
        const ellipse: EllipseShape = {
          common: defaultCommon,
          drawing: childDrawing,
          attr: 0,
          center: { x: 0, y: 0 },
          axis1: { x: 0, y: 0 },
          axis2: { x: 0, y: 0 },
          start1: { x: 0, y: 0 },
          end1: { x: 0, y: 0 },
          start2: { x: 0, y: 0 },
          end2: { x: 0, y: 0 },
        };
        parseEllipseShapeData(sTagData, ellipse);
        children.push({ kind: 'ellipse', data: ellipse });
        break;
      }
      case HWPTAG_SHAPE_COMPONENT_ARC: {
        const arc: ArcShape = {
          common: defaultCommon,
          drawing: childDrawing,
          arcType: 0,
          center: { x: 0, y: 0 },
          axis1: { x: 0, y: 0 },
          axis2: { x: 0, y: 0 },
        };
        parseArcShapeData(sTagData, arc);
        children.push({ kind: 'arc', data: arc });
        break;
      }
      case HWPTAG_SHAPE_COMPONENT_POLYGON: {
        const poly: PolygonShape = {
          common: defaultCommon,
          drawing: childDrawing,
          points: [],
        };
        parsePolygonShapeData(sTagData, poly);
        children.push({ kind: 'polygon', data: poly });
        break;
      }
      case HWPTAG_SHAPE_COMPONENT_CURVE: {
        const curve: CurveShape = {
          common: defaultCommon,
          drawing: childDrawing,
          points: [],
          segmentTypes: [],
        };
        parseCurveShapeData(sTagData, curve);
        children.push({ kind: 'curve', data: curve });
        break;
      }
      case HWPTAG_SHAPE_COMPONENT_PICTURE: {
        const picture = parsePicture(
          defaultCommon,
          childDrawing.shapeAttr,
          sTagData,
        );
        children.push({ kind: 'picture', data: picture });
        break;
      }
      default: {
        const rect: RectangleShape = {
          common: defaultCommon,
          drawing: childDrawing,
          roundRate: 0,
          xCoords: [0, 0, 0, 0],
          yCoords: [0, 0, 0, 0],
        };
        children.push({ kind: 'rectangle', data: rect });
        break;
      }
    }
  }

  return children;
}

// ============================================================
// 그림 개체 파싱
// ============================================================

function parsePicture(
  common: CommonObjAttr,
  shapeAttr: ShapeComponentAttr,
  data: Uint8Array,
): Picture {
  const r = new ByteReader(data);

  const borderColor = r.readColorRef();
  const borderWidth = r.readI32();
  const borderAttrRaw = r.readU32();
  const borderAttr: ShapeBorderLine = {
    color: borderColor,
    width: borderWidth,
    attr: borderAttrRaw,
    outlineStyle: 0,
  };

  const borderX: number[] = [];
  const borderY: number[] = [];
  for (let i = 0; i < 4; i++) borderX.push(r.readI32());
  for (let i = 0; i < 4; i++) borderY.push(r.readI32());

  const crop = {
    left: r.readI32(),
    top: r.readI32(),
    right: r.readI32(),
    bottom: r.readI32(),
  };

  const padding = {
    left: r.readI16(),
    right: r.readI16(),
    top: r.readI16(),
    bottom: r.readI16(),
  };

  const brightness = r.readI8();
  const contrast = r.readI8();
  const effectVal = r.readU8();
  let effect: ImageEffect;
  switch (effectVal) {
    case 1: effect = ImageEffect.GrayScale; break;
    case 2: effect = ImageEffect.BlackWhite; break;
    case 3: effect = ImageEffect.Pattern8x8; break;
    default: effect = ImageEffect.RealPic; break;
  }
  const binDataId = r.readU16();

  return {
    common,
    shapeAttr,
    borderColor,
    borderWidth,
    borderAttr,
    borderX,
    borderY,
    crop,
    padding,
    imageAttr: {
      brightness,
      contrast,
      effect,
      binDataId,
    },
    borderOpacity: 0,
    instanceId: 0,
    caption: undefined,
  };
}

// ============================================================
// 개별 도형 데이터 파서
// ============================================================

function parseLineShapeData(
  data: Uint8Array,
  line: LineShape,
  _isConnector: boolean,
): void {
  const r = new ByteReader(data);
  line.start = { x: r.readI32(), y: r.readI32() };
  line.end = { x: r.readI32(), y: r.readI32() };

  if (!_isConnector) {
    line.startedRightOrBottom = r.remaining() >= 4 ? r.readI32() !== 0 : false;
  }
  // 연결선 파싱은 간소화 (필요시 확장)
}

function parseRectShapeData(
  data: Uint8Array,
  rect: RectangleShape,
): void {
  const r = new ByteReader(data);
  rect.roundRate = r.readU8();
  for (let i = 0; i < 4; i++) {
    rect.xCoords[i] = r.readI32();
    rect.yCoords[i] = r.readI32();
  }
}

function parseEllipseShapeData(
  data: Uint8Array,
  ellipse: EllipseShape,
): void {
  const r = new ByteReader(data);
  ellipse.attr = r.readU32();
  ellipse.center = { x: r.readI32(), y: r.readI32() };
  ellipse.axis1 = { x: r.readI32(), y: r.readI32() };
  ellipse.axis2 = { x: r.readI32(), y: r.readI32() };
  ellipse.start1 = { x: r.readI32(), y: r.readI32() };
  ellipse.end1 = { x: r.readI32(), y: r.readI32() };
  ellipse.start2 = { x: r.readI32(), y: r.readI32() };
  ellipse.end2 = { x: r.readI32(), y: r.readI32() };
}

function parseArcShapeData(data: Uint8Array, arc: ArcShape): void {
  const r = new ByteReader(data);
  arc.arcType = r.readU8();
  arc.center = { x: r.readI32(), y: r.readI32() };
  arc.axis1 = { x: r.readI32(), y: r.readI32() };
  arc.axis2 = { x: r.readI32(), y: r.readI32() };
}

function parsePolygonShapeData(
  data: Uint8Array,
  poly: PolygonShape,
): void {
  const r = new ByteReader(data);
  const cnt = r.readI32();
  poly.points = [];
  for (let i = 0; i < cnt; i++) {
    poly.points.push({ x: r.readI32(), y: r.readI32() });
  }
}

function parseCurveShapeData(
  data: Uint8Array,
  curve: CurveShape,
): void {
  const r = new ByteReader(data);
  const cnt = r.readI32();
  curve.points = [];
  for (let i = 0; i < cnt; i++) {
    curve.points.push({ x: r.readI32(), y: r.readI32() });
  }
  curve.segmentTypes = [];
  if (cnt > 0) {
    for (let i = 0; i < cnt - 1; i++) {
      curve.segmentTypes.push(r.remaining() >= 1 ? r.readU8() : 0);
    }
  }
  // 4바이트 패딩
  if (r.remaining() >= 4) r.readU32();
}

// ============================================================
// 헬퍼
// ============================================================

function parseTextBoxFromListHeader(
  listHeaderData: Uint8Array | undefined,
  paragraphs: import('../../model/index.js').Paragraph[],
): TextBox {
  const textBox: TextBox = {
    listAttr: 0,
    verticalAlign: VerticalAlign.Top,
    marginLeft: 0,
    marginRight: 0,
    marginTop: 0,
    marginBottom: 0,
    maxWidth: 0,
    paragraphs,
  };

  if (listHeaderData) {
    const lr = new ByteReader(listHeaderData);
    const _paraCount = lr.readU32();
    textBox.listAttr = lr.readU32();
    const vAlign = ((textBox.listAttr >> 5) & 0x03);
    switch (vAlign) {
      case 1: textBox.verticalAlign = VerticalAlign.Center; break;
      case 2: textBox.verticalAlign = VerticalAlign.Bottom; break;
      default: textBox.verticalAlign = VerticalAlign.Top; break;
    }
    textBox.marginLeft = lr.readI16();
    textBox.marginRight = lr.readI16();
    textBox.marginTop = lr.readI16();
    textBox.marginBottom = lr.readI16();
    textBox.maxWidth = lr.readU32();
  }

  return textBox;
}

function createDefaultShapeComponentAttr(): ShapeComponentAttr {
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
    renderSx: 0,
    renderSy: 0,
    renderB: 0,
    renderC: 0,
  };
}

function createDefaultCommonObjAttr(): CommonObjAttr {
  return {
    ctrlId: 0,
    attr: 0,
    verticalOffset: 0,
    horizontalOffset: 0,
    width: 0,
    height: 0,
    zOrder: 0,
    margin: { left: 0, right: 0, top: 0, bottom: 0 },
    instanceId: 0,
    preventPageBreak: 0,
    treatAsChar: false,
    vertRelTo: VertRelTo.Paper,
    vertAlign: VertAlign.Top,
    horzRelTo: HorzRelTo.Paper,
    horzAlign: HorzAlign.Left,
    textWrap: TextWrap.Square,
    widthCriterion: SizeCriterion.Absolute,
    heightCriterion: SizeCriterion.Absolute,
    description: '',
  };
}

function createDefaultDrawingObjAttr(): DrawingObjAttr {
  return {
    shapeAttr: createDefaultShapeComponentAttr(),
    borderLine: { color: 0, width: 0, attr: 0, outlineStyle: 0 },
    fill: { fillType: 0, solid: undefined, gradient: undefined, image: undefined, alpha: 0 },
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
