/**
 * HWPX ZIP 컨테이너 읽기
 *
 * HWPX 파일은 ZIP 아카이브이다. fflate를 사용하여 내부 파일을 읽는다.
 */

import { unzipSync } from 'fflate';

/** HWPX ZIP 컨테이너 리더 */
export class HwpxReader {
  private files: Record<string, Uint8Array>;

  private constructor(files: Record<string, Uint8Array>) {
    this.files = files;
  }

  /** ZIP 아카이브를 연다. */
  static open(data: Uint8Array): HwpxReader {
    try {
      const files = unzipSync(data);
      return new HwpxReader(files);
    } catch (e) {
      throw new Error(`HWPX ZIP 열기 실패: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  /** 지정한 경로의 파일을 바이트 배열로 읽는다. */
  readFile(path: string): Uint8Array | undefined {
    return this.files[path];
  }

  /** 지정한 경로의 파일을 UTF-8 문자열로 읽는다. */
  readFileAsString(path: string): string | undefined {
    const data = this.files[path];
    if (!data) return undefined;
    return new TextDecoder('utf-8').decode(data);
  }

  /** 아카이브 내 파일 목록을 반환한다. */
  listFiles(): string[] {
    return Object.keys(this.files);
  }
}
