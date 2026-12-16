import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ClientsGallery from '../ClientsGallery';

describe('ClientsGallery', () => {
  it('shows the six clients with Nelixia open', () => {
    render(<ClientsGallery />);
    expect(screen.getByRole('group', { name: 'Nos clients' })).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Redex',
      'Howa',
      'Nelixia',
      'Missenard',
      'CB Surfaces',
      'Fondation Féron-Vrau',
    ]);
    expect(screen.getByRole('button', { name: 'Nelixia' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByRole('link')).toBeNull(); // Nelixia has no case study yet
  });

  it('shows the case-study link for clients that have one', () => {
    render(<ClientsGallery />);
    fireEvent.click(screen.getByRole('button', { name: 'Redex' }));
    expect(screen.getByRole('link', { name: "Lire l'étude de cas" })).toHaveAttribute('href', '#etude-redex');
  });

  it('never lets a colon start a line', () => {
    render(<ClientsGallery />);
    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/ :/);
    expect(text).toMatch(/ :/);
  });
});
