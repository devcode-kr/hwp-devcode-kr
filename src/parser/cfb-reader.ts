/**
 * CFB (Compound File Binary) 컨테이너 읽기
 *
 * HWP 파일의 OLE/CFB 컨테이너를 열고 스트림을 추출한다.
 * - FileHeader: 256바이트, 비압축
 * - DocInfo: 레코드 스트림, 압축 가능
 * - BodyText/Section{N}: 레코드 스트림, 압축 가능
 * - ViewText/Section{N}: 배포용 문서 (암호화 + 압축)
 * - BinData/BIN{XXXX}.{ext}: 바이너리 데이터
 */

import CFB from 'cfb';
import { inflateSync, unzlibSync } from 'fflate';
import { CfbError } from './errors.js';

/** CFB 엔트리 정보 */
export interface CfbEntryInfo {
  path: string;
  size: number;
  isStream: boolean;
}

/**
 * zlib/deflate 압축 해제
 *
 * HWP는 raw deflate (wbits=-15) 사용. 실패 시 표준 zlib도 시도.
 */
export function decompressStream(data: Uint8Array): Uint8Array {
  // raw deflate (wbits=-15) 시도
  try {
    return inflateSync(data);
  } catch {
    // ignore
  }

  // 표준 zlib 시도
  try {
    return unzlibSync(data);
  } catch (e) {
    throw new CfbError(
      `압축 해제 실패: ${e instanceof Error ? e.message : String(e)}`,
    );
  }
}

/** CFB 컨테이너 리더 */
export class CfbReader {
  private cfb: CFB.CFB$Container;

  private constructor(cfb: CFB.CFB$Container) {
    this.cfb = cfb;
  }

  /** 바이트 데이터에서 CFB 컨테이너 열기 */
  static open(data: Uint8Array): CfbReader {
    try {
      const cfb = CFB.read(data, { type: 'array' });
      return new CfbReader(cfb);
    } catch (e) {
      throw new CfbError(
        `CFB 열기 실패: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  /** 스트림 존재 여부 확인 */
  hasStream(path: string): boolean {
    return CFB.find(this.cfb, path) != null;
  }

  /** 스트림 원본 데이터 읽기 (압축 해제 없이) */
  readStreamRaw(path: string): Uint8Array {
    const entry = CFB.find(this.cfb, path);
    if (!entry) {
      throw new CfbError(`스트림 없음: ${path}`);
    }
    if (!entry.content) {
      throw new CfbError(`스트림 읽기 실패: ${path}: 내용 없음`);
    }
    // entry.content may be a Buffer or Uint8Array
    return new Uint8Array(entry.content);
  }

  /** FileHeader 스트림 읽기 (256바이트, 항상 비압축) */
  readFileHeader(): Uint8Array {
    return this.readStreamRaw('/FileHeader');
  }

  /** DocInfo 스트림 읽기 (압축 가능) */
  readDocInfo(compressed: boolean): Uint8Array {
    const raw = this.readStreamRaw('/DocInfo');
    if (compressed) {
      return decompressStream(raw);
    }
    return raw;
  }

  /**
   * 본문 섹션 스트림 읽기
   *
   * 배포용 문서의 경우 ViewText/Section{N}에서 읽는다.
   * 일반 문서는 BodyText/Section{N}에서 읽는다.
   * 배포용 문서의 경우, 이 함수는 raw 암호화 데이터를 반환한다.
   * 호출자가 별도로 복호화를 수행해야 한다.
   */
  readBodyTextSection(
    index: number,
    compressed: boolean,
    distribution: boolean,
  ): Uint8Array {
    if (distribution) {
      // 배포용 문서: ViewText 스트림 (암호화됨 -> 호출자가 복호화)
      const viewtextPath = `/ViewText/Section${index}`;
      if (this.hasStream(viewtextPath)) {
        return this.readStreamRaw(viewtextPath);
      }
    }

    // 일반 문서: BodyText 스트림
    const bodytextPath = `/BodyText/Section${index}`;
    if (this.hasStream(bodytextPath)) {
      const raw = this.readStreamRaw(bodytextPath);
      return compressed ? decompressStream(raw) : raw;
    }

    // 루트 레벨 Section (구버전 호환)
    const sectionPath = `/Section${index}`;
    if (this.hasStream(sectionPath)) {
      const raw = this.readStreamRaw(sectionPath);
      return compressed ? decompressStream(raw) : raw;
    }

    throw new CfbError(`스트림 없음: Section${index}`);
  }

  /** BinData 스트림 읽기 (BinData/BIN{XXXX}.{ext}) */
  readBinData(storageName: string): Uint8Array {
    const path = `/BinData/${storageName}`;
    return this.readStreamRaw(path);
  }

  /** 미리보기 이미지 스트림 읽기 (PrvImage) */
  readPreviewImage(): Uint8Array | undefined {
    if (this.hasStream('/PrvImage')) {
      try {
        return this.readStreamRaw('/PrvImage');
      } catch {
        return undefined;
      }
    }
    return undefined;
  }

  /** 미리보기 텍스트 스트림 읽기 (PrvText, UTF-16LE) */
  readPreviewText(): string | undefined {
    if (!this.hasStream('/PrvText')) {
      return undefined;
    }

    let data: Uint8Array;
    try {
      data = this.readStreamRaw('/PrvText');
    } catch {
      return undefined;
    }

    if (data.length < 2) {
      return undefined;
    }

    // UTF-16LE 디코딩
    const codes: number[] = [];
    for (let i = 0; i + 1 < data.length; i += 2) {
      codes.push(data[i] | (data[i + 1] << 8));
    }
    const text = String.fromCharCode(...codes);

    return text.length === 0 ? undefined : text;
  }

  /** 본문 섹션 수 계산 */
  sectionCount(): number {
    let count = 0;
    while (true) {
      const hasBody = this.hasStream(`/BodyText/Section${count}`);
      const hasView = this.hasStream(`/ViewText/Section${count}`);
      const hasRoot = this.hasStream(`/Section${count}`);

      if (hasBody || hasView || hasRoot) {
        count++;
      } else {
        break;
      }
    }
    return count;
  }

  /** BinData 스토리지의 스트림 이름 목록 */
  listBinData(): string[] {
    const names: string[] = [];
    if (!this.cfb.FileIndex) return names;

    for (const entry of this.cfb.FileIndex) {
      const name = entry.name;
      // cfb package stores full path in FullPaths array
      // Check via FullPaths
    }

    // Use FullPaths for path-based filtering
    if (this.cfb.FullPaths) {
      for (let i = 0; i < this.cfb.FullPaths.length; i++) {
        const fullPath = this.cfb.FullPaths[i];
        if (fullPath.startsWith('/BinData/') && !fullPath.endsWith('/')) {
          const name = fullPath.slice('/BinData/'.length);
          if (name.length > 0) {
            names.push(name);
          }
        }
      }
    }

    return names;
  }

  /** 모든 엔트리 목록 (경로, 크기, 스트림 여부) */
  listAllEntries(): CfbEntryInfo[] {
    const entries: CfbEntryInfo[] = [];
    if (!this.cfb.FullPaths || !this.cfb.FileIndex) return entries;

    for (let i = 0; i < this.cfb.FullPaths.length; i++) {
      const fullPath = this.cfb.FullPaths[i];
      const fileEntry = this.cfb.FileIndex[i];
      if (!fullPath || fullPath === '/') continue;

      const isStream = !fullPath.endsWith('/');
      const size = fileEntry?.content ? fileEntry.content.length : 0;

      entries.push({
        path: fullPath,
        size,
        isStream,
      });
    }

    return entries;
  }
}
