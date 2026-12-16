import { CARGO_LABEL } from '../world/cargo';
import { workerName } from '../world/workers';
import type { Branch, Bounds, RealmData } from '../types';
import type { Icons } from './icons';

/**
 * The inventory: one card per economic branch of the realm, like the production
 * chains in Settlers. Built branches show their worker, goods and districts;
 * planned ones are greyed out.
 */
export class Inventory {
  private el: HTMLElement;
  private body: HTMLElement;
  private title: HTMLElement;
  private sub: HTMLElement;
  private opener: HTMLElement | null = null;
  open = false;

  constructor(
    el: HTMLElement,
    private icons: Icons,
    private fly: (bounds: Bounds) => void,
  ) {
    this.el = el;
    this.el.innerHTML = `
      <div class="inv-panel" role="dialog" aria-modal="true" aria-labelledby="inv-title">
        <header class="inv-head">
          <div><h2 id="inv-title"></h2><p class="inv-sub"></p></div>
          <button type="button" class="inv-close" aria-label="Close the inventory">&times;</button>
        </header>
        <div class="inv-grid"></div>
      </div>`;
    this.title = el.querySelector('#inv-title')!;
    this.sub = el.querySelector('.inv-sub')!;
    this.body = el.querySelector('.inv-grid')!;
    el.querySelector('.inv-close')!.addEventListener('click', () => this.close());
    el.addEventListener('pointerdown', (e) => {
      if (e.target === el) this.close(); // click on the dim backdrop
    });
  }

  show(realm: RealmData): void {
    this.opener = document.activeElement as HTMLElement | null;
    this.render(realm);
    this.el.hidden = false;
    void this.el.offsetWidth;
    this.el.classList.add('shown');
    this.open = true;
    this.el.querySelector<HTMLElement>('.inv-close')!.focus();
  }

  close(): void {
    if (!this.open) return;
    this.open = false;
    this.el.classList.remove('shown');
    window.setTimeout(() => {
      if (!this.open) this.el.hidden = true;
    }, 220);
    this.opener?.focus?.();
  }

  private render(realm: RealmData): void {
    const built = realm.branches.filter((b) => b.status === 'built').length;
    this.title.textContent = `${realm.meta.icon} Inventory of ${realm.meta.title}`;
    this.sub.textContent =
      realm.branches.length === 0
        ? 'No economic branches have been defined for this realm yet.'
        : `${built} of ${realm.branches.length} economic branches are built.${built > 0 ? ' Click a district to fly there.' : ' They are planned chapters.'}`;

    this.body.replaceChildren(...realm.branches.map((b, i) => this.card(realm, b, i)));
  }

  private card(realm: RealmData, b: Branch, index: number): HTMLElement {
    const card = document.createElement('article');
    card.className = `inv-card ${b.status}`;
    card.style.animationDelay = `${index * 45}ms`;

    // Picture: the worker's portrait, or the branch's emoji when there is none.
    const pic = document.createElement('div');
    pic.className = 'inv-pic';
    const url = b.worker ? this.icons.worker(b.worker) : null;
    if (url) {
      const img = document.createElement('img');
      img.src = url;
      img.alt = workerName(b.worker!);
      pic.append(img);
    } else {
      pic.textContent = b.icon;
      pic.classList.add('emoji');
    }

    const head = document.createElement('div');
    head.className = 'inv-title';
    const name = document.createElement('h3');
    name.textContent = `${b.icon} ${b.title}`;
    const chip = document.createElement('span');
    chip.className = `inv-chip ${b.status}`;
    chip.textContent = b.status === 'built' ? 'Built' : 'Planned';
    head.append(name, chip);

    const top = document.createElement('div');
    top.className = 'inv-top';
    const text = document.createElement('div');
    text.append(head);
    if (b.worker) {
      const w = document.createElement('p');
      w.className = 'inv-worker';
      w.textContent = `Worker: ${workerName(b.worker)}`;
      text.append(w);
    }
    top.append(pic, text);

    const summary = document.createElement('p');
    summary.className = 'inv-summary';
    summary.textContent = b.summary;

    const concept = document.createElement('p');
    concept.className = 'inv-concept';
    const label = document.createElement('strong');
    label.textContent = `${realm.meta.labels.science.replace(/^In /, 'In ')}: `;
    concept.append(label, document.createTextNode(b.concept));

    card.append(top, summary, concept);

    if (b.goods.length > 0) {
      const goods = document.createElement('div');
      goods.className = 'inv-goods';
      for (const g of b.goods) {
        const item = document.createElement('span');
        item.className = 'inv-good';
        const u = this.icons.cargo(g);
        if (u) {
          const img = document.createElement('img');
          img.src = u;
          img.alt = '';
          item.append(img);
        }
        item.append(document.createTextNode(CARGO_LABEL[g]));
        goods.append(item);
      }
      card.append(goods);
    }

    if (b.topics.length > 0) {
      const row = document.createElement('div');
      row.className = 'inv-topics';
      for (const t of b.topics) {
        const topic = realm.topics.find((x) => x.id === t.id)!;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = `→ ${t.title}`;
        btn.addEventListener('click', () => {
          this.close();
          this.fly(topic.bounds);
        });
        row.append(btn);
      }
      card.append(row);
    }
    return card;
  }
}
