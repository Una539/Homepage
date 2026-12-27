import { For } from 'solid-js';
import { artwork } from '../content/halftone.js';

export default function Halftone() {
  return (
    <svg class="halftone" viewBox={`0 0 ${artwork.width} ${artwork.height}`} aria-hidden="true" fill="currentColor">
      <For each={artwork.dots}>{(dot) => <circle cx={dot.x} cy={dot.y} r={dot.size} />}</For>
    </svg>
  );
}
