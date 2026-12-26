/**
 * Inline styles set over the ones React rendered, and taken back later. Where React writes a new
 * value in the meantime, that value is the one that comes back, so the two never disagree.
 *
 * To tell the two apart, set a value React doesn't write itself, such as `calc(120px)`.
 */
export class HeldStyles {
  readonly #held = new Map<HTMLElement, Map<string, { own: string; before: string }>>();

  set(element: HTMLElement, property: string, value: string): void {
    let properties = this.#held.get(element);
    if (!properties) this.#held.set(element, (properties = new Map()));
    const current = element.style.getPropertyValue(property);
    const held = properties.get(property);
    const before = held && current === held.own ? held.before : current;
    element.style.setProperty(property, value);
    properties.set(property, { own: element.style.getPropertyValue(property), before });
  }

  release(): void {
    for (const [{ style }, properties] of this.#held) {
      for (const [property, { own, before }] of properties) {
        if (style.getPropertyValue(property) === own) style.setProperty(property, before);
      }
    }
    this.#held.clear();
  }
}
