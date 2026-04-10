/**
 * hwp-devcode-kr — HWP/HWPX 문서 파서 (순수 TypeScript)
 *
 * Public API 엔트리 포인트
 */

// ─── Parser ────────────────────────────────────────────

export {
  parseDocument,
  parseHwp,
  parseHwpx,
  detectFormat,
  FileFormat,
} from './parser/index.js';

// ─── Parser internals (advanced usage) ─────────────────

export {
  CfbReader,
  parseFileHeader,
  parseDocInfo,
  parseBodyTextSection,
  parseControl,
  parseBinDataRecord,
  binDataStorageName,
  HwpParseError,
  CfbError,
  HeaderError,
  RecordError,
} from './parser/index.js';

// ─── Model types ───────────────────────────────────────

export * from './model/index.js';

// ─── Convenience Class ─────────────────────────────────

import { parseDocument } from './parser/index.js';
import type { Document, HwpVersion, Section, Paragraph } from './model/index.js';

/**
 * HWP 문서 래퍼 클래스
 *
 * 파싱된 문서에 대한 편의 메서드를 제공한다.
 */
export class HwpDocument {
  private readonly doc: Document;

  private constructor(doc: Document) {
    this.doc = doc;
  }

  /**
   * 바이트 데이터에서 HWP/HWPX 문서를 파싱하여 HwpDocument를 생성한다.
   *
   * @param data 파일 바이트 데이터 (Uint8Array)
   * @returns 파싱된 HwpDocument 인스턴스
   */
  static fromBuffer(data: Uint8Array): HwpDocument {
    return new HwpDocument(parseDocument(data));
  }

  /**
   * 이미 파싱된 Document로부터 HwpDocument를 생성한다.
   *
   * @param doc 파싱된 Document 객체
   * @returns HwpDocument 인스턴스
   */
  static fromDocument(doc: Document): HwpDocument {
    return new HwpDocument(doc);
  }

  /** 파싱된 Document 객체를 반환한다 */
  get document(): Document {
    return this.doc;
  }

  /**
   * 문서의 모든 텍스트를 추출한다.
   *
   * 모든 섹션, 문단의 텍스트를 줄바꿈으로 연결하여 반환한다.
   * 빈 문단은 빈 줄로 표현된다.
   */
  extractText(): string {
    const lines: string[] = [];

    for (const section of this.doc.sections) {
      collectParagraphTexts(section.paragraphs, lines);
    }

    return lines.join('\n');
  }

  /**
   * 문서 기본 정보를 반환한다.
   */
  getDocumentInfo(): {
    version: HwpVersion;
    sectionCount: number;
    paragraphCount: number;
  } {
    let paragraphCount = 0;
    for (const section of this.doc.sections) {
      paragraphCount += section.paragraphs.length;
    }

    return {
      version: this.doc.header.version,
      sectionCount: this.doc.sections.length,
      paragraphCount,
    };
  }
}

/** 문단 리스트에서 텍스트를 수집한다 */
function collectParagraphTexts(paragraphs: Paragraph[], lines: string[]): void {
  for (const para of paragraphs) {
    lines.push(para.text);
  }
}
