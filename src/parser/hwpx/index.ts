/**
 * HWPX 파일 파서 모듈
 *
 * HWPX(XML 기반 HWP) 파일을 파싱하여 Document 모델로 변환한다.
 * HWPX는 ZIP 패키지 내 XML 파일로 구성된 KS X 6101:2024 표준 포맷이다.
 *
 * ## 파싱 순서
 * 1. ZIP 컨테이너 열기 (reader)
 * 2. content.hpf → 섹션 파일 목록 추출 (content)
 * 3. header.xml → DocInfo 변환 (header)
 * 4. section*.xml → Section 변환 (section)
 * 5. BinData → 이미지 로딩
 */

import { HwpxReader } from './reader.js';
import { parseContentHpf } from './content.js';
import { parseHwpxHeader } from './header.js';
import { parseHwpxSection } from './section.js';
import type { Document, FileHeader, Section, BinDataContent, BinData } from '../../model/index.js';
import { BinDataType, BinDataCompression, BinDataStatus } from '../../model/index.js';

export { HwpxReader } from './reader.js';
export { parseContentHpf } from './content.js';
export { parseHwpxHeader } from './header.js';
export { parseHwpxSection } from './section.js';

/**
 * HWPX 파일 바이트 데이터를 파싱하여 Document IR로 변환
 */
export function parseHwpx(data: Uint8Array): Document {
  // 1. ZIP 컨테이너 열기
  const reader = HwpxReader.open(data);

  // 2. content.hpf → 섹션 파일 목록 + BinData 목록
  const contentXml = reader.readFileAsString('Contents/content.hpf');
  if (!contentXml) {
    throw new Error('HWPX 파일에 Contents/content.hpf가 없습니다');
  }
  const packageInfo = parseContentHpf(contentXml);

  // 3. header.xml → DocInfo, DocProperties
  const headerXml = reader.readFileAsString('Contents/header.xml');
  if (!headerXml) {
    throw new Error('HWPX 파일에 Contents/header.xml이 없습니다');
  }
  const { docInfo, docProperties } = parseHwpxHeader(headerXml);

  // BinData 목록을 DocInfo에 등록
  for (let i = 0; i < packageInfo.binDataItems.length; i++) {
    const item = packageInfo.binDataItems[i];
    const ext = item.href.split('.').pop() ?? 'dat';
    const binData: BinData = {
      attr: 0,
      dataType: BinDataType.Embedding,
      compression: BinDataCompression.Default,
      status: BinDataStatus.NotAccessed,
      absPath: undefined,
      relPath: undefined,
      storageId: i + 1,
      extension: ext,
    };
    docInfo.binDataList.push(binData);
  }

  // 4. section*.xml → Section 변환
  const sections: Section[] = [];
  for (const sectionHref of packageInfo.sectionFiles) {
    // href는 "Contents/section0.xml" 형식
    const sectionXml = reader.readFileAsString(sectionHref);
    if (sectionXml) {
      try {
        const section = parseHwpxSection(sectionXml);
        sections.push(section);
      } catch (e) {
        console.warn(`경고: ${sectionHref} 파싱 실패:`, e);
        sections.push({ sectionDef: {} as Section['sectionDef'], paragraphs: [] });
      }
    } else {
      console.warn(`경고: ${sectionHref} 파일을 찾을 수 없습니다`);
      sections.push({ sectionDef: {} as Section['sectionDef'], paragraphs: [] });
    }
  }

  // 5. BinData 이미지 로딩
  const binDataContent: BinDataContent[] = [];
  for (let i = 0; i < packageInfo.binDataItems.length; i++) {
    const item = packageInfo.binDataItems[i];
    const data = reader.readFile(item.href);
    if (data) {
      const ext = item.href.split('.').pop() ?? 'dat';
      binDataContent.push({
        id: i + 1,
        data,
        extension: ext,
      });
    } else {
      console.warn(`경고: BinData '${item.href}' 로드 실패`);
    }
  }

  // Document 조립
  const header: FileHeader = {
    version: { major: 5, minor: 1, build: 0, revision: 0 },
    flags: 0,
    compressed: false,
    encrypted: false,
    distribution: false,
  };

  docProperties.sectionCount = sections.length;

  return {
    header,
    docProperties,
    docInfo,
    sections,
    preview: undefined,
    binDataContent,
  };
}
