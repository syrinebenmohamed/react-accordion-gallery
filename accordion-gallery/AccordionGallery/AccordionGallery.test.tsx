import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AccordionGallery, { type AccordionGalleryItem } from './index';

const items: AccordionGalleryItem[] = [
  { image: 'a.jpg', label: 'Alpha', eyebrow: 'Secteur A', description: 'Texte A', link: '/a' },
  { image: 'b.jpg', label: 'Bravo', description: 'Texte B' },
  { image: 'c.jpg', label: 'Charlie', link: '/c', linkLabel: 'Voir Charlie', target: '_blank' },
  { image: 'd.jpg', label: 'Delta' },
];

const button = (name: string) => screen.getByRole('button', { name });
const openIndex = () =>
  screen.getAllByRole('button').findIndex((b) => b.getAttribute('aria-expanded') === 'true');
const panelOf = (name: string) => button(name).closest('li') as HTMLLIElement;
const isExposed = (el: Element) => !el.closest('[aria-hidden="true"]');
const progressFill = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.ag-progress-fill');

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('structure and accessibility', () => {
  it('renders one heading with one button per item, in a named group', () => {
    render(<AccordionGallery items={items} ariaLabel="Nos clients" />);
    expect(screen.getByRole('group', { name: 'Nos clients' })).toBeInTheDocument();
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.map((h) => h.textContent)).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta']);
    headings.forEach((h) => expect(h.querySelector('button')).not.toBeNull());
  });

  it('opens defaultIndex and keeps exactly one panel open', () => {
    render(<AccordionGallery items={items} defaultIndex={2} />);
    const states = screen.getAllByRole('button').map((b) => b.getAttribute('aria-expanded'));
    expect(states).toEqual(['false', 'false', 'true', 'false']);
  });

  it('exposes each name to screen readers exactly once', () => {
    render(<AccordionGallery items={items} />);
    for (const { label } of items) {
      const exposed = screen.getAllByText(label).filter(isExposed);
      expect(exposed, label).toHaveLength(1);
      expect(exposed[0].closest('button')).not.toBeNull();
    }
  });

  it('exposes only the open panel content', () => {
    render(<AccordionGallery items={items} />);
    expect(isExposed(screen.getByText('Texte A'))).toBe(true);
    expect(isExposed(screen.getByText('Secteur A'))).toBe(true);
    expect(isExposed(screen.getByText('Texte B'))).toBe(false);
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName('Voir plus');
    expect(links[0]).toHaveAttribute('href', '/a');
  });

  it('links each button to the content it controls', () => {
    render(<AccordionGallery items={items} />);
    const b = button('Bravo');
    const content = document.getElementById(b.getAttribute('aria-controls') ?? '');
    expect(content).toHaveTextContent('Texte B');
  });

  it('uses the requested heading level', () => {
    render(<AccordionGallery items={items} headingLevel={2} />);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4);
  });
});

describe('opening panels', () => {
  it('opens on click and reports the new index', () => {
    const onChange = vi.fn();
    render(<AccordionGallery items={items} trigger="click" onChange={onChange} />);
    fireEvent.click(button('Charlie'));
    expect(openIndex()).toBe(2);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('does not report a change when the open panel is clicked again', () => {
    const onChange = vi.fn();
    render(<AccordionGallery items={items} onChange={onChange} />);
    fireEvent.click(button('Alpha'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('uses the item link label and secures new-tab links', () => {
    render(<AccordionGallery items={items} defaultIndex={2} />);
    const link = screen.getByRole('link', { name: 'Voir Charlie' });
    expect(link).toHaveAttribute('href', '/c');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('opens on mouse hover after the delay', () => {
    vi.useFakeTimers();
    render(<AccordionGallery items={items} hoverDelay={90} />);
    fireEvent.pointerMove(panelOf('Delta'), { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(89));
    expect(openIndex()).toBe(0);
    act(() => vi.advanceTimersByTime(1));
    expect(openIndex()).toBe(3);
  });

  it('cancels the hover when the mouse leaves before the delay', () => {
    vi.useFakeTimers();
    render(<AccordionGallery items={items} hoverDelay={90} />);
    fireEvent.pointerMove(panelOf('Delta'), { pointerType: 'mouse' });
    fireEvent.pointerLeave(panelOf('Delta'));
    act(() => vi.advanceTimersByTime(500));
    expect(openIndex()).toBe(0);
  });

  it('ignores hover from touch, and all hover in click mode', () => {
    vi.useFakeTimers();
    const { rerender } = render(<AccordionGallery items={items} />);
    fireEvent.pointerMove(panelOf('Delta'), { pointerType: 'touch' });
    act(() => vi.advanceTimersByTime(500));
    expect(openIndex()).toBe(0);

    rerender(<AccordionGallery items={items} trigger="click" />);
    fireEvent.pointerMove(panelOf('Delta'), { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(500));
    expect(openIndex()).toBe(0);
  });
});

describe('keyboard', () => {
  it('moves focus with arrows, Home and End, wrapping around, and opens the focused panel', () => {
    render(<AccordionGallery items={items} />);
    act(() => button('Alpha').focus());

    const press = (key: string) => fireEvent.keyDown(document.activeElement as Element, { key });

    press('ArrowRight');
    expect(button('Bravo')).toHaveFocus();
    expect(openIndex()).toBe(1);

    press('ArrowDown');
    expect(button('Charlie')).toHaveFocus();

    press('End');
    expect(button('Delta')).toHaveFocus();
    expect(openIndex()).toBe(3);

    press('ArrowRight');
    expect(button('Alpha')).toHaveFocus();

    press('ArrowLeft');
    expect(button('Delta')).toHaveFocus();

    press('Home');
    expect(button('Alpha')).toHaveFocus();
    expect(openIndex()).toBe(0);
  });

  it('leaves other keys alone', () => {
    render(<AccordionGallery items={items} />);
    act(() => button('Alpha').focus());
    const event = fireEvent.keyDown(button('Alpha'), { key: 'a' });
    expect(event).toBe(true); // not prevented
    expect(button('Alpha')).toHaveFocus();
  });
});

describe('controlled mode', () => {
  it('follows activeIndex and only asks for changes', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <AccordionGallery items={items} activeIndex={1} onChange={onChange} />,
    );
    expect(openIndex()).toBe(1);

    fireEvent.click(button('Delta'));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(3);
    expect(openIndex()).toBe(1);

    rerender(<AccordionGallery items={items} activeIndex={3} onChange={onChange} />);
    expect(openIndex()).toBe(3);
  });
});

describe('autoplay', () => {
  it('is off by default', () => {
    const { container } = render(<AccordionGallery items={items} />);
    expect(progressFill(container)).toBeNull();
  });

  it('moves to the next panel when the progress bar ends, wrapping at the end', () => {
    const { container } = render(<AccordionGallery items={items} autoplay={3000} defaultIndex={2} />);
    const fill = progressFill(container) as HTMLElement;
    expect(fill.style.animationDuration).toBe('3000ms');
    expect(fill.style.animationPlayState).toBe('running');

    fireEvent.animationEnd(fill);
    expect(openIndex()).toBe(3);
    fireEvent.animationEnd(progressFill(container) as HTMLElement);
    expect(openIndex()).toBe(0);
  });

  it('pauses with the paused prop and while the mouse is over the gallery', () => {
    const { container, rerender } = render(<AccordionGallery items={items} autoplay={3000} paused />);
    expect(progressFill(container)?.style.animationPlayState).toBe('paused');

    rerender(<AccordionGallery items={items} autoplay={3000} />);
    expect(progressFill(container)?.style.animationPlayState).toBe('running');

    const root = screen.getByRole('group');
    fireEvent.pointerMove(root, { pointerType: 'mouse' });
    expect(progressFill(container)?.style.animationPlayState).toBe('paused');
    fireEvent.pointerLeave(root);
    expect(progressFill(container)?.style.animationPlayState).toBe('running');
  });

  it('is disabled when the visitor prefers reduced motion', () => {
    vi.stubGlobal(
      'matchMedia',
      (query: string) =>
        ({
          matches: query.includes('reduce'),
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    const { container } = render(<AccordionGallery items={items} autoplay={3000} />);
    expect(progressFill(container)).toBeNull();
  });
});

describe('props and edge cases', () => {
  it('renders nothing without items', () => {
    const { container } = render(<AccordionGallery items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('clamps an out-of-range defaultIndex', () => {
    render(<AccordionGallery items={items} defaultIndex={42} />);
    expect(openIndex()).toBe(3);
  });

  it.each([
    [0.5, '3'], // 0.5 * 3 / 0.5
    [0.1, '1'], // clamped up to 1 / items: panels share the row equally
    [2, '27'], // clamped down to 0.9
  ])('turns expandRatio %s into a grow factor of %s', (ratio, grow) => {
    render(<AccordionGallery items={items} expandRatio={ratio} />);
    const root = screen.getByRole('group');
    expect(Number(root.style.getPropertyValue('--ag-grow')).toFixed(0)).toBe(grow);
  });

  it('passes height, overlay colour, className and style to the wrapper', () => {
    render(
      <AccordionGallery
        items={items}
        height={400}
        overlayColor="#111014"
        className="extra"
        style={{ marginTop: 12 }}
      />,
    );
    const root = screen.getByRole('group');
    expect(root).toHaveClass('ag', 'extra');
    expect(root.style.getPropertyValue('--ag-height')).toBe('400px');
    expect(root.style.getPropertyValue('--ag-overlay')).toBe('#111014');
    expect(root.style.marginTop).toBe('12px');
  });
});
