# CLAUDE.md — hwp-devcode-kr

## 프로젝트 개요

**목표**: rhwp Rust 구현을 순수 TypeScript로 마이그레이션하여 npm 패키지 + AI MCP 서버로 배포

- **소스 참조**: `/home/eitetu/git/hwp-workspace/rhwp/` (Rust 구현, 변경 금지)
- **구현 대상**: `/home/eitetu/git/hwp-workspace/hwp-devcode-kr/` (TypeScript, 현재 위치)

**개발 단계:**
1. **Phase 1** (현재): 파서 + 모델 레이어 순수 TypeScript 구현
2. **Phase 2**: 렌더러 레이어 (SVG/HTML)
3. **Phase 3**: MCP 서버 + npm 배포

**편집 기능은 포함하지 않는다.**

## 기술 스택

- TypeScript (strict mode)
- `cfb` — OLE/CFB 컨테이너 (HWP binary)
- `fflate` — ZIP/deflate (HWPX)
- `@modelcontextprotocol/sdk` — MCP 서버
- `tsup` — 빌드

## 문서 생성 규칙

모든 문서는 한국어로 작성한다.

## 하네스: HWP TypeScript 마이그레이션

**목표:** Rust HWP 파서/렌더러를 순수 TypeScript로 포팅하고 MCP 서버로 배포

**에이전트 팀:**
| 에이전트 | 역할 |
|---------|------|
| hwp-analyst | Rust 코드 분석 → TypeScript 설계 문서 생성 |
| hwp-implementer | TypeScript 코드 구현 |
| hwp-validator | Rust CLI 출력과 비교하여 구현 검증 |

**스킬:**
| 스킬 | 용도 | 사용 에이전트 |
|------|------|-------------|
| hwp-migrate | 전체 마이그레이션 오케스트레이터 | 전체 팀 |
| hwp-module-port | 단일 모듈 포팅 방법론 (HWP 포맷, Rust→TS 패턴) | analyst, implementer |
| hwp-mcp-build | MCP 서버 + npm 패키지 구축 | implementer |

**실행 규칙:**
- HWP 파서/렌더러 모듈 포팅 작업 시 `hwp-migrate` 스킬로 에이전트 팀 실행
- 단순 질문/코드 확인은 에이전트 팀 없이 직접 응답
- 모든 에이전트는 `model: "opus"` 사용
- 중간 산출물: `_workspace/` 디렉토리

**MCP 도구 목록 (구현 목표):**
- `parse_hwp` — HWP/HWPX → 문서 구조 JSON
- `extract_text` — 텍스트 추출
- `render_page_svg` — 페이지 SVG (Phase 2 이후)
- `get_document_info` — 문서 메타데이터

**디렉토리 구조:**
```
.claude/
├── agents/
│   ├── hwp-analyst.md
│   ├── hwp-implementer.md
│   └── hwp-validator.md
└── skills/
    ├── hwp-migrate/
    │   ├── SKILL.md
    │   └── references/
    │       └── parser-module-map.md
    ├── hwp-module-port/
    │   ├── SKILL.md
    │   └── references/
    │       ├── parser-module-map.md
    │       └── rust-to-ts-patterns.md
    └── hwp-mcp-build/
        └── SKILL.md
```

**변경 이력:**
| 날짜 | 변경 내용 | 대상 | 사유 |
|------|----------|------|------|
| 2026-04-10 | 초기 구성 | 전체 | rhwp Rust→TS 마이그레이션 하네스 구축 |
| 2026-04-10 | HWP 공식 스펙 참조 추가 | hwp-module-port, hwp-analyst | docs/specs/ 스펙 문서 추가 — 애매한 구현 시 참조 |
