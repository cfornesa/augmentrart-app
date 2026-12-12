import { aframeTemplate } from './aframe.js';
import { c2Template } from './c2.js';
import { p5Template } from './p5.js';
import { svgTemplate } from './svg.js';
import { threejsTemplate } from './threejs.js';
export type PieceTemplate = {
  id: string;
  label: string;
  library: string | null;
  version: string | null;
  htmlCode: string;
  cssCode: string;
  generatedCode: string;
};
export const templates: readonly PieceTemplate[] = [
  { id: 'blank', label: 'Blank', library: null, version: null, htmlCode: '', cssCode: '', generatedCode: '' },
  threejsTemplate, aframeTemplate, svgTemplate, p5Template, c2Template,
];

export function findTemplate(id: unknown): PieceTemplate | undefined {
  return typeof id === 'string' ? templates.find((template) => template.id === id) : undefined;
}
