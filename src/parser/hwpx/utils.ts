/**
 * HWPX 파서 공통 유틸리티 — 경량 SAX-like XML 파서
 *
 * HWPX XML은 well-formed이고 비교적 단순하므로
 * 외부 의존성 없이 직접 파싱한다.
 */

// ─── XML Element ────────────────────────────────────────

/** 파싱된 XML 요소 */
export interface XmlElement {
  /** 태그 이름 (네임스페이스 접두사 포함, 예: "hp:p") */
  tag: string;
  /** 속성 맵 */
  attrs: Record<string, string>;
  /** 자식 요소 */
  children: XmlElement[];
  /** 텍스트 콘텐츠 */
  text: string;
  /** 자기 닫힘 태그 여부 */
  selfClosing: boolean;
}

// ─── XML Parser ─────────────────────────────────────────

/**
 * XML 문자열을 파싱하여 루트 XmlElement를 반환한다.
 * HWPX XML의 제한된 구조만 지원 (CDATA, 처리 명령은 스킵).
 */
export function parseXml(xmlString: string): XmlElement {
  const root: XmlElement = { tag: '', attrs: {}, children: [], text: '', selfClosing: false };
  const stack: XmlElement[] = [root];
  let pos = 0;
  const len = xmlString.length;

  while (pos < len) {
    const ltIdx = xmlString.indexOf('<', pos);
    if (ltIdx < 0) {
      // 남은 텍스트
      const remaining = xmlString.slice(pos);
      if (remaining.trim()) {
        stack[stack.length - 1].text += decodeXmlEntities(remaining);
      }
      break;
    }

    // '<' 앞의 텍스트
    if (ltIdx > pos) {
      const textContent = xmlString.slice(pos, ltIdx);
      if (textContent.trim()) {
        stack[stack.length - 1].text += decodeXmlEntities(textContent);
      }
    }

    // XML 선언, 주석, CDATA, 처리 명령 스킵
    if (xmlString.startsWith('<?', ltIdx)) {
      const end = xmlString.indexOf('?>', ltIdx);
      pos = end < 0 ? len : end + 2;
      continue;
    }
    if (xmlString.startsWith('<!--', ltIdx)) {
      const end = xmlString.indexOf('-->', ltIdx);
      pos = end < 0 ? len : end + 3;
      continue;
    }
    if (xmlString.startsWith('<![CDATA[', ltIdx)) {
      const end = xmlString.indexOf(']]>', ltIdx);
      if (end >= 0) {
        stack[stack.length - 1].text += xmlString.slice(ltIdx + 9, end);
        pos = end + 3;
      } else {
        pos = len;
      }
      continue;
    }
    if (xmlString.startsWith('<!', ltIdx)) {
      const end = xmlString.indexOf('>', ltIdx);
      pos = end < 0 ? len : end + 1;
      continue;
    }

    const gtIdx = xmlString.indexOf('>', ltIdx);
    if (gtIdx < 0) {
      pos = len;
      break;
    }

    const tagContent = xmlString.slice(ltIdx + 1, gtIdx);
    pos = gtIdx + 1;

    // 닫힘 태그
    if (tagContent.startsWith('/')) {
      if (stack.length > 1) {
        stack.pop();
      }
      continue;
    }

    // 자기 닫힘 태그 또는 여는 태그
    const isSelfClosing = tagContent.endsWith('/');
    const rawTag = isSelfClosing ? tagContent.slice(0, -1).trim() : tagContent.trim();

    // 태그 이름과 속성 분리
    const spaceIdx = rawTag.search(/[\s\t\n\r]/);
    const tagName = spaceIdx < 0 ? rawTag : rawTag.slice(0, spaceIdx);
    const attrString = spaceIdx < 0 ? '' : rawTag.slice(spaceIdx + 1);

    const element: XmlElement = {
      tag: tagName,
      attrs: parseAttributes(attrString),
      children: [],
      text: '',
      selfClosing: isSelfClosing,
    };

    stack[stack.length - 1].children.push(element);

    if (!isSelfClosing) {
      stack.push(element);
    }
  }

  // 루트에 자식이 하나면 그것을 반환, 아니면 래핑 루트 반환
  return root.children.length === 1 ? root.children[0] : root;
}

// ─── Attribute Parser ───────────────────────────────────

function parseAttributes(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (!attrStr) return attrs;

  // 정규식으로 name="value" 또는 name='value' 패턴 매칭
  const re = /(\S+?)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrStr)) !== null) {
    attrs[m[1]] = decodeXmlEntities(m[2] ?? m[3] ?? '');
  }
  return attrs;
}

// ─── Entity Decoder ─────────────────────────────────────

function decodeXmlEntities(s: string): string {
  if (!s.includes('&')) return s;
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

// ─── Query Helpers ──────────────────────────────────────

/** 네임스페이스 접두사를 제거하고 로컬 이름만 반환 */
export function localName(tag: string): string {
  const idx = tag.indexOf(':');
  return idx >= 0 ? tag.slice(idx + 1) : tag;
}

/** 요소와 그 하위에서 로컬 이름이 일치하는 모든 요소를 재귀적으로 찾는다 */
export function findElements(el: XmlElement, tagLocalName: string): XmlElement[] {
  const result: XmlElement[] = [];
  for (const child of el.children) {
    if (localName(child.tag) === tagLocalName) {
      result.push(child);
    }
    result.push(...findElements(child, tagLocalName));
  }
  return result;
}

/** 직계 자식에서 로컬 이름이 일치하는 첫 번째 요소를 찾는다 */
export function findChild(el: XmlElement, tagLocalName: string): XmlElement | undefined {
  return el.children.find(c => localName(c.tag) === tagLocalName);
}

/** 직계 자식에서 로컬 이름이 일치하는 모든 요소를 찾는다 */
export function findChildren(el: XmlElement, tagLocalName: string): XmlElement[] {
  return el.children.filter(c => localName(c.tag) === tagLocalName);
}

/** 속성 값을 문자열로 가져온다 */
export function getAttr(el: XmlElement, name: string): string | undefined {
  return el.attrs[name];
}

/** 속성 값을 정수로 가져온다 */
export function getAttrInt(el: XmlElement, name: string): number | undefined {
  const val = el.attrs[name];
  if (val === undefined) return undefined;
  const n = parseInt(val, 10);
  return isNaN(n) ? undefined : n;
}

/** 속성 값을 float로 가져온다 */
export function getAttrFloat(el: XmlElement, name: string): number | undefined {
  const val = el.attrs[name];
  if (val === undefined) return undefined;
  const n = parseFloat(val);
  return isNaN(n) ? undefined : n;
}

/** 속성 값을 boolean으로 가져온다 ("true", "1" → true) */
export function getAttrBool(el: XmlElement, name: string): boolean {
  const val = el.attrs[name];
  return val === 'true' || val === '1';
}

// ─── Color Parser ───────────────────────────────────────

/**
 * "#RRGGBB" 또는 "#AARRGGBB" 형식의 색상을 HWP ColorRef(0x00BBGGRR)로 변환
 */
export function parseColorStr(s: string): number {
  if (s === 'none' || !s) {
    return 0xFFFFFFFF; // 투명/없음
  }
  const hex = s.startsWith('#') ? s.slice(1) : s;
  if (hex.length === 6) {
    const v = parseInt(hex, 16);
    if (!isNaN(v)) {
      const r = (v >> 16) & 0xFF;
      const g = (v >> 8) & 0xFF;
      const b = v & 0xFF;
      return (b << 16) | (g << 8) | r;
    }
  } else if (hex.length === 8) {
    const v = parseInt(hex, 16);
    if (!isNaN(v)) {
      const r = (v >> 16) & 0xFF;
      const g = (v >> 8) & 0xFF;
      const b = v & 0xFF;
      return (b << 16) | (g << 8) | r;
    }
  }
  return 0x00000000; // 검정
}

/**
 * 테두리 너비 문자열 ("0.12 mm" 등)을 HWP 두께 인덱스로 변환
 */
export function parseBorderWidth(s: string): number {
  const mm = parseFloat(s.split(/\s/)[0]) || 0.12;
  if (mm <= 0.12) return 0;
  if (mm <= 0.3) return 1;
  if (mm <= 0.5) return 2;
  if (mm <= 1.0) return 3;
  if (mm <= 1.5) return 4;
  return 5;
}
