import type { Info } from '../types';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

type Placement = 'above' | 'below' | 'left' | 'right';

/** The parchment speech bubble. Plain HTML, so text stays crisp and selectable. */
export class Bubble {
  private el: HTMLElement;
  private onClose: () => void;

  constructor(el: HTMLElement, onClose: () => void) {
    this.el = el;
    this.onClose = onClose;
  }

  /** `target` (browser pixels) is the thing the bubble points at and must not cover. */
  show(info: Info, target: Box, labels: { story: string; science: string }): void {
    this.el.replaceChildren();

    const close = document.createElement('button');
    close.className = 'bubble-close';
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '×';
    close.addEventListener('click', () => this.onClose());

    const title = document.createElement('h2');
    title.textContent = info.title;

    const chip = document.createElement('span');
    chip.className = 'bubble-chip';
    chip.textContent = info.term;

    this.el.append(close, title, chip, this.section(labels.story, info.story), this.section(labels.science, info.science));

    this.el.hidden = false;
    this.el.classList.remove('pop'); // restart the pop-in animation
    void this.el.offsetWidth;
    this.el.classList.add('pop');

    this.move(target);
  }

  /** Re-point the bubble (used after the window is resized). */
  move(t: Box): void {
    const margin = 12;
    const gap = 20;
    const topBar = 64; // keep clear of the realm menu
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = this.el.offsetWidth;
    const h = this.el.offsetHeight;
    const cx = (t.left + t.right) / 2;
    const cy = (t.top + t.bottom) / 2;

    const placement: Placement =
      t.top - gap - h >= topBar
        ? 'above'
        : t.right + gap + w + margin <= vw
          ? 'right'
          : t.left - gap - w - margin >= 0
            ? 'left'
            : t.bottom + gap + h + margin <= vh
              ? 'below'
              : 'above';

    const clampX = (x: number): number => Math.max(margin, Math.min(x, vw - w - margin));
    const clampY = (y: number): number => Math.max(margin, Math.min(y, vh - h - margin));
    let left: number;
    let top: number;
    if (placement === 'above' || placement === 'below') {
      left = clampX(cx - w / 2);
      top = clampY(placement === 'above' ? t.top - gap - h : t.bottom + gap);
    } else {
      top = clampY(cy - h / 2);
      left = clampX(placement === 'right' ? t.right + gap : t.left - gap - w);
    }

    this.el.style.left = `${left}px`;
    this.el.style.top = `${top}px`;
    this.el.style.setProperty('--arrow-x', `${Math.max(24, Math.min(cx - left, w - 24))}px`);
    this.el.style.setProperty('--arrow-y', `${Math.max(24, Math.min(cy - top, h - 24))}px`);
    this.el.dataset.placement = placement;
  }

  hide(): void {
    this.el.hidden = true;
  }

  private section(label: string, text: string): HTMLElement {
    const s = document.createElement('section');
    const h = document.createElement('h3');
    h.textContent = label;
    const p = document.createElement('p');
    p.textContent = text;
    s.append(h, p);
    return s;
  }
}
