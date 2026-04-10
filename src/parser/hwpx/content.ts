/**
 * content.hpf 파싱 — 패키지 매니페스트에서 섹션 파일 목록과 BinData 목록 추출
 *
 * content.hpf는 OPF(Open Packaging Format) 형식의 XML로,
 * <opf:manifest> 내의 <opf:item> 요소에서 섹션/이미지 파일을 식별한다.
 */

import { parseXml, localName, findElements, getAttr } from './utils.js';
import type { XmlElement } from './utils.js';

/** 패키지 내 파일 항목 */
export interface PackageItem {
  /** 파일 경로 (ZIP 내 상대 경로, 예: "BinData/image1.png") */
  href: string;
  /** MIME 유형 */
  mediaType: string;
  /** 항목 ID */
  id: string;
}

/** content.hpf 파싱 결과 */
export interface PackageInfo {
  /** 섹션 XML 파일 경로 목록 (순서 보존) */
  sectionFiles: string[];
  /** BinData 항목 목록 */
  binDataItems: PackageItem[];
}

/**
 * content.hpf XML을 파싱하여 섹션/BinData 목록을 추출한다.
 */
export function parseContentHpf(xml: string): PackageInfo {
  const root = parseXml(xml);
  const info: PackageInfo = { sectionFiles: [], binDataItems: [] };

  // 모든 item 수집
  const allItems: Array<{ id: string; href: string; mediaType: string }> = [];
  for (const el of findElements(root, 'item')) {
    const id = getAttr(el, 'id') ?? '';
    const href = getAttr(el, 'href') ?? '';
    const mediaType = getAttr(el, 'media-type') ?? '';
    if (id && href) {
      allItems.push({ id, href, mediaType });
    }
  }

  // spine 순서 수집
  const spineOrder: string[] = [];
  for (const el of findElements(root, 'itemref')) {
    const idref = getAttr(el, 'idref');
    if (idref) {
      spineOrder.push(idref);
    }
  }

  // spine 순서대로 섹션 파일 추출
  for (const idref of spineOrder) {
    const item = allItems.find(i => i.id === idref);
    if (item && item.mediaType === 'application/xml' && item.href.includes('section')) {
      info.sectionFiles.push(item.href);
    }
  }

  // spine에 없는 섹션도 manifest에서 추출 (fallback)
  if (info.sectionFiles.length === 0) {
    const sectionItems = allItems
      .filter(i => i.mediaType === 'application/xml' && i.href.includes('section'))
      .sort((a, b) => a.href.localeCompare(b.href));
    info.sectionFiles = sectionItems.map(i => i.href);
  }

  // BinData 항목 추출
  for (const item of allItems) {
    if (item.href.startsWith('BinData/') || item.href.includes('/BinData/')) {
      info.binDataItems.push({
        href: item.href,
        mediaType: item.mediaType,
        id: item.id,
      });
    }
  }

  return info;
}
