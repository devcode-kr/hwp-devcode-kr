/**
 * 그림 개체 (Picture, ImageData, CropInfo)
 */

import type { ColorRef, Padding } from './types';
import type { ShapeBorderLine } from './style';
import type { CommonObjAttr, ShapeComponentAttr, Caption } from './shape';

// ─── Enums ──────────────────────────────────────────────

/** 이미지 효과 */
export const enum ImageEffect {
  RealPic = 0,
  GrayScale = 1,
  BlackWhite = 2,
  Pattern8x8 = 3,
}

/** 이미지 형식 */
export const enum ImageFormat {
  Bmp = 0,
  Jpg = 1,
  Png = 2,
  Gif = 3,
  Tiff = 4,
  Wmf = 5,
  Emf = 6,
  Unknown = 7,
}

// ─── Interfaces ─────────────────────────────────────────

/** 그림 개체 (HWPTAG_SHAPE_COMPONENT_PICTURE) */
export interface Picture {
  /** 개체 공통 속성 */
  common: CommonObjAttr;
  /** 개체 요소 속성 */
  shapeAttr: ShapeComponentAttr;
  /** 테두리 색 */
  borderColor: ColorRef;
  /** 테두리 두께 */
  borderWidth: number;
  /** 테두리 속성 */
  borderAttr: ShapeBorderLine;
  /** 이미지 테두리 좌표 X */
  /** @length 4 */
  borderX: number[];
  /** 이미지 테두리 좌표 Y */
  /** @length 4 */
  borderY: number[];
  /** 자르기 정보 */
  crop: CropInfo;
  /** 안쪽 여백 */
  padding: Padding;
  /** 그림 속성 */
  imageAttr: ImageAttr;
  /** 테두리 투명도 */
  borderOpacity: number;
  /** 인스턴스 ID */
  instanceId: number;
  /** 캡션 */
  caption: Caption | undefined;
}

/** 자르기 정보 */
export interface CropInfo {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** 이미지 속성 */
export interface ImageAttr {
  /** 밝기 */
  brightness: number;
  /** 명암 */
  contrast: number;
  /** 그림 효과 */
  effect: ImageEffect;
  /** BinData ID 참조 */
  binDataId: number;
}

/** 이미지 데이터 (실제 바이너리 데이터) */
export interface ImageData {
  /** 이미지 형식 */
  format: ImageFormat;
  /** 바이너리 데이터 */
  data: Uint8Array;
}
