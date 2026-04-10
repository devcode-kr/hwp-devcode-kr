/**
 * HWP/HWPX 파서 오케스트레이터
 *
 * 파일 포맷 감지, CFB 파싱 흐름, 문서 조립, 자동 번호 할당을 담당한다.
 */

import { CfbReader, decompressStream } from './cfb-reader.js';
import { parseFileHeader } from './header.js';
import { parseDocInfo } from './doc-info.js';
import { parseBodyTextSection } from './body-text.js';
import { binDataStorageName } from './bin-data.js';
import { parseHwpx as parseHwpxImpl } from './hwpx/index.js';
import { HwpParseError } from './errors.js';
import type {
  Document,
  Section,
  DocInfo,
  Preview,
  PreviewImage,
  HwpVersion,
} from '../model/index.js';
import {
  PreviewImageFormat,
  BinDataType,
  AutoNumberType,
} from '../model/index.js';
import type { BinDataContent, BinData } from '../model/index.js';
import type { Paragraph } from '../model/index.js';
import type { Control } from '../model/index.js';

// ─── Format Detection ──────────────────────────────────

/** 파일 포맷 종류 */
export enum FileFormat {
  /** HWP 5.0 바이너리 (CFB/OLE 컨테이너) */
  Hwp = 'hwp',
  /** HWPX (XML 기반, ZIP 컨테이너) */
  Hwpx = 'hwpx',
  /** 알 수 없는 포맷 */
  Unknown = 'unknown',
}

/**
 * 파일 데이터의 매직 바이트로 포맷을 감지한다.
 *
 * - CFB/OLE 시그니처: D0 CF 11 E0
 * - ZIP 시그니처: 50 4B 03 04
 */
export function detectFormat(data: Uint8Array): FileFormat {
  if (data.length >= 8) {
    // CFB/OLE 시그니처
    if (data[0] === 0xd0 && data[1] === 0xcf && data[2] === 0x11 && data[3] === 0xe0) {
      return FileFormat.Hwp;
    }
    // ZIP 시그니처
    if (data[0] === 0x50 && data[1] === 0x4b && data[2] === 0x03 && data[3] === 0x04) {
      return FileFormat.Hwpx;
    }
  }
  return FileFormat.Unknown;
}

// ─── Main Parse Functions ──────────────────────────────

/**
 * 포맷 자동 감지 후 적절한 파서로 파싱
 *
 * @param data 파일 바이트 데이터
 * @returns 파싱된 Document
 */
export function parseDocument(data: Uint8Array): Document {
  const format = detectFormat(data);
  switch (format) {
    case FileFormat.Hwpx:
      return parseHwpx(data);
    case FileFormat.Hwp:
      return parseHwp(data);
    default:
      // 알 수 없는 포맷은 HWP로 시도
      return parseHwp(data);
  }
}

/**
 * HWP 5.0 바이너리 파일 파싱
 *
 * 파싱 순서:
 * 1. CFB 컨테이너 열기
 * 2. FileHeader 파싱 (버전, 플래그)
 * 3. 암호화 확인
 * 4. DocInfo 파싱 (참조 테이블)
 * 5. BodyText 섹션별 파싱
 * 6. 미리보기 추출
 * 7. BinData 로드
 * 8. Document 조립
 * 9. 자동 번호 할당
 */
export function parseHwp(data: Uint8Array): Document {
  // 1. CFB 컨테이너 열기
  const cfb = CfbReader.open(data);

  // 2. FileHeader 파싱
  const headerData = cfb.readFileHeader();
  const fileHeader = parseFileHeader(headerData);

  // 3. 암호화 확인
  if (fileHeader.encrypted) {
    throw new HwpParseError('Encrypted documents are not supported');
  }

  const { compressed, distribution } = fileHeader;

  // 4. DocInfo 파싱
  const docInfoData = cfb.readDocInfo(compressed);
  const { docInfo, docProperties } = parseDocInfo(docInfoData);

  // 5. BodyText 섹션별 파싱
  const sectionCount = cfb.sectionCount();
  const sections: Section[] = [];
  for (let i = 0; i < sectionCount; i++) {
    try {
      const sectionData = cfb.readBodyTextSection(i, compressed, distribution);
      const section = parseBodyTextSection(sectionData, docInfo);
      sections.push(section);
    } catch (e) {
      // 개별 섹션 파싱 실패 시 빈 섹션으로 대체 (전체 실패 방지)
      console.warn(
        `경고: Section${i} 파싱 실패: ${e instanceof Error ? e.message : String(e)}`,
      );
      sections.push(createEmptySection());
    }
  }

  // 6. 미리보기 추출
  const preview = extractPreview(cfb);

  // 7. BinData 로드
  const binDataContent = loadBinDataContent(cfb, docInfo.binDataList);

  // 8. Document 조립
  const doc: Document = {
    header: fileHeader,
    docProperties,
    docInfo,
    sections,
    preview,
    binDataContent,
  };

  // 9. 자동 번호 할당
  assignAutoNumbers(doc);

  return doc;
}

/**
 * HWPX (XML/ZIP) 파일 파싱
 */
export function parseHwpx(data: Uint8Array): Document {
  const doc = parseHwpxImpl(data);
  assignAutoNumbers(doc);
  return doc;
}

// ─── Helper: Preview ───────────────────────────────────

/** 미리보기 데이터 추출 (PrvImage, PrvText) */
function extractPreview(cfb: CfbReader): Preview | undefined {
  const imageData = cfb.readPreviewImage();
  const text = cfb.readPreviewText();

  // 둘 다 없으면 undefined
  if (imageData === undefined && text === undefined) {
    return undefined;
  }

  let image: PreviewImage | undefined;
  if (imageData !== undefined) {
    const format = detectImageFormat(imageData);
    image = { format, data: imageData };
  }

  return { image, text };
}

/** 이미지 포맷 감지 (BMP/GIF) */
function detectImageFormat(data: Uint8Array): PreviewImageFormat {
  if (data.length >= 2 && data[0] === 0x42 && data[1] === 0x4d) {
    return PreviewImageFormat.Bmp;
  }
  if (data.length >= 3 && data[0] === 0x47 && data[1] === 0x49 && data[2] === 0x46) {
    return PreviewImageFormat.Gif;
  }
  return PreviewImageFormat.Unknown;
}

// ─── Helper: BinData ───────────────────────────────────

/** BinData 스토리지에서 바이너리 데이터 로드 */
function loadBinDataContent(
  cfb: CfbReader,
  binDataList: BinData[],
): BinDataContent[] {
  const contents: BinDataContent[] = [];

  for (const bd of binDataList) {
    // Embedding 타입만 로드 (Link는 외부 파일, Storage는 OLE)
    if (bd.dataType !== BinDataType.Embedding) {
      continue;
    }

    const ext = bd.extension ?? 'dat';
    const storageName = binDataStorageName(bd.storageId - 1, ext);

    try {
      const data = cfb.readBinData(storageName);

      // 압축 해제 시도 (실패하면 원본 사용)
      let decompressed: Uint8Array;
      try {
        decompressed = decompressStream(data);
      } catch {
        decompressed = data;
      }

      contents.push({
        id: bd.storageId,
        data: decompressed,
        extension: ext,
      });
    } catch (e) {
      console.warn(
        `경고: BinData '${storageName}' 로드 실패: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  return contents;
}

// ─── Helper: Empty Section ─────────────────────────────

/** 빈 섹션 생성 (파싱 실패 시 대체용) */
function createEmptySection(): Section {
  return {
    sectionDef: {
      flags: 0,
      columnSpacing: 0,
      defaultTabSpacing: 0,
      pageNum: 0,
      pageNumType: 0,
      pictureNum: 0,
      tableNum: 0,
      equationNum: 0,
      pageDef: {
        width: 0,
        height: 0,
        marginLeft: 0,
        marginRight: 0,
        marginTop: 0,
        marginBottom: 0,
        marginHeader: 0,
        marginFooter: 0,
        marginGutter: 0,
        attr: 0,
        landscape: false,
        binding: 0,
      },
      footnoteShape: {
        attr: 0,
        numberFormat: 0,
        userChar: '',
        prefixChar: '',
        suffixChar: '',
        startNumber: 0,
        separatorLength: 0,
        separatorMarginTop: 0,
        separatorMarginBottom: 0,
        noteSpacing: 0,
        separatorLineType: 0,
        separatorLineWidth: 0,
        separatorColor: 0,
        numbering: 0,
        placement: 0,
      },
      endnoteShape: {
        attr: 0,
        numberFormat: 0,
        userChar: '',
        prefixChar: '',
        suffixChar: '',
        startNumber: 0,
        separatorLength: 0,
        separatorMarginTop: 0,
        separatorMarginBottom: 0,
        noteSpacing: 0,
        separatorLineType: 0,
        separatorLineWidth: 0,
        separatorColor: 0,
        numbering: 0,
        placement: 0,
      },
      pageBorderFill: {
        attr: 0,
        spacingLeft: 0,
        spacingRight: 0,
        spacingTop: 0,
        spacingBottom: 0,
        borderFillId: 0,
      },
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
    },
    paragraphs: [],
  };
}

// ─── Auto Number Assignment ────────────────────────────

/** AutoNumberType → 카운터 인덱스 매핑 */
function counterIndex(t: AutoNumberType): number {
  switch (t) {
    case AutoNumberType.Page:
      return 0;
    case AutoNumberType.Footnote:
      return 1;
    case AutoNumberType.Endnote:
      return 2;
    case AutoNumberType.Picture:
      return 3;
    case AutoNumberType.Table:
      return 4;
    case AutoNumberType.Equation:
      return 5;
    default:
      return 0;
  }
}

/**
 * 문서 내 모든 AutoNumber 컨트롤에 번호를 할당한다.
 * NewNumber 컨트롤을 만나면 해당 종류의 카운터를 리셋한다.
 *
 * 카운터 종류 (6가지): Page, Footnote, Endnote, Picture, Table, Equation
 * DocProperties의 시작 번호로 초기화, 구역 정의에서 추가 리셋 가능.
 */
function assignAutoNumbers(doc: Document): void {
  // 번호 종류별 카운터 — DocProperties 시작번호로 초기화 (0-based)
  const counters: [number, number, number, number, number, number] = [
    Math.max(0, doc.docProperties.pageStartNum - 1),
    Math.max(0, doc.docProperties.footnoteStartNum - 1),
    Math.max(0, doc.docProperties.endnoteStartNum - 1),
    Math.max(0, doc.docProperties.pictureStartNum - 1),
    Math.max(0, doc.docProperties.tableStartNum - 1),
    Math.max(0, doc.docProperties.equationStartNum - 1),
  ];

  for (const section of doc.sections) {
    // 구역별 시작번호 반영: 0이 아니면 해당 카운터를 리셋
    const sd = section.sectionDef;
    if (sd.pictureNum > 0) {
      counters[3] = Math.max(0, sd.pictureNum - 1);
    }
    if (sd.tableNum > 0) {
      counters[4] = Math.max(0, sd.tableNum - 1);
    }
    if (sd.equationNum > 0) {
      counters[5] = Math.max(0, sd.equationNum - 1);
    }
    if (sd.pageNum > 0) {
      counters[0] = Math.max(0, sd.pageNum - 1);
    }

    // 본문 문단
    for (const para of section.paragraphs) {
      assignAutoNumbersInControls(para.controls, counters);
    }
  }
}

/** 컨트롤 목록에서 AutoNumber를 찾아 번호를 할당한다 (재귀) */
function assignAutoNumbersInControls(
  controls: Control[],
  counters: [number, number, number, number, number, number],
): void {
  for (const ctrl of controls) {
    switch (ctrl.kind) {
      case 'autoNumber': {
        const idx = counterIndex(ctrl.data.numberType);
        counters[idx] += 1;
        ctrl.data.assignedNumber = counters[idx];
        break;
      }
      case 'newNumber': {
        const idx = counterIndex(ctrl.data.numberType);
        counters[idx] = Math.max(0, ctrl.data.number - 1);
        break;
      }
      case 'table': {
        // 표 내부 셀의 문단도 처리
        for (const cell of ctrl.data.cells) {
          for (const para of cell.paragraphs) {
            assignAutoNumbersInControls(para.controls, counters);
          }
        }
        // 표 캡션 처리
        if (ctrl.data.caption) {
          for (const para of ctrl.data.caption.paragraphs) {
            assignAutoNumbersInControls(para.controls, counters);
          }
        }
        break;
      }
      case 'picture': {
        // 그림 캡션 처리
        if (ctrl.data.caption) {
          for (const para of ctrl.data.caption.paragraphs) {
            assignAutoNumbersInControls(para.controls, counters);
          }
        }
        break;
      }
      case 'shape': {
        // ShapeObject discriminated union 처리
        const shape = ctrl.data;
        switch (shape.kind) {
          case 'group': {
            // 묶음 개체 캡션
            if (shape.data.caption) {
              for (const para of shape.data.caption.paragraphs) {
                assignAutoNumbersInControls(para.controls, counters);
              }
            }
            break;
          }
          case 'line':
          case 'rectangle':
          case 'ellipse':
          case 'arc':
          case 'polygon':
          case 'curve': {
            // 그리기 개체: drawing 속성의 캡션/글상자 처리
            const drawing = shape.data.drawing;
            if (drawing.caption) {
              for (const para of drawing.caption.paragraphs) {
                assignAutoNumbersInControls(para.controls, counters);
              }
            }
            if (drawing.textBox) {
              for (const para of drawing.textBox.paragraphs) {
                assignAutoNumbersInControls(para.controls, counters);
              }
            }
            break;
          }
          case 'picture': {
            // ShapeObject의 picture variant — 캡션 처리
            if (shape.data.caption) {
              for (const para of shape.data.caption.paragraphs) {
                assignAutoNumbersInControls(para.controls, counters);
              }
            }
            break;
          }
        }
        break;
      }
      case 'header': {
        for (const para of ctrl.data.paragraphs) {
          assignAutoNumbersInControls(para.controls, counters);
        }
        break;
      }
      case 'footer': {
        for (const para of ctrl.data.paragraphs) {
          assignAutoNumbersInControls(para.controls, counters);
        }
        break;
      }
      case 'footnote': {
        for (const para of ctrl.data.paragraphs) {
          assignAutoNumbersInControls(para.controls, counters);
        }
        break;
      }
      case 'endnote': {
        for (const para of ctrl.data.paragraphs) {
          assignAutoNumbersInControls(para.controls, counters);
        }
        break;
      }
      default:
        // 기타 컨트롤은 무시
        break;
    }
  }
}

// ─── Re-exports ────────────────────────────────────────

export { CfbReader } from './cfb-reader.js';
export { parseFileHeader } from './header.js';
export { parseDocInfo } from './doc-info.js';
export { parseBodyTextSection } from './body-text.js';
export { parseControl } from './control.js';
export { parseBinDataRecord, binDataStorageName } from './bin-data.js';
export { HwpParseError, CfbError, HeaderError, RecordError } from './errors.js';
