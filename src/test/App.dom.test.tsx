import {render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {beforeEach, describe, expect, it} from 'vitest';
import App from '../App';
import {errorLogger} from '../lib/errorLogger';

describe('Library Management System DOM and Layout Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    errorLogger.clear();
  });

  it('renders semantic HTML5 landmarks and CSS Flexbox/Grid architectural regions', () => {
    const {container} = render(<App />);

    expect(container.querySelector('header')).toBeInTheDocument();
    expect(container.querySelector('nav')).toBeInTheDocument();
    expect(container.querySelector('main')).toBeInTheDocument();
    expect(container.querySelectorAll('section').length).toBeGreaterThanOrEqual(4);
    expect(container.querySelectorAll('article').length).toBe(6);
    expect(container.querySelector('footer')).toBeInTheDocument();

    expect(container.querySelector('.site-header-bar')).toBeInTheDocument();
    expect(container.querySelector('.hero-grid')).toBeInTheDocument();
    expect(container.querySelector('.metrics-grid')).toBeInTheDocument();
    expect(container.querySelector('.action-toolbar')).toBeInTheDocument();
    expect(container.querySelector('.catalog-grid')).toBeInTheDocument();
    expect(container.querySelector('.acquisition-form-grid')).toBeInTheDocument();
    expect(container.querySelector('.footer-grid')).toBeInTheDocument();
  });

  it('validates form inputs inline, blocks invalid submissions, and logs structured validation errors', async () => {
    const user = userEvent.setup();
    render(<App />);

    const form = screen.getByRole('form', {name: /add new book to catalog/i});
    await user.type(within(form).getByLabelText(/book title/i), '99');
    await user.type(within(form).getByLabelText(/isbn/i), '978-0-134-68599-0');
    await user.click(within(form).getByRole('button', {name: /add to catalog/i}));

    expect(within(form).getByRole('alert')).toHaveTextContent(/correct the highlighted fields/i);
    expect(within(form).getByText(/title must include alphabetic characters/i)).toBeInTheDocument();
    expect(within(form).getByText(/enter a valid isbn-10 or isbn-13/i)).toBeInTheDocument();

    const logTable = screen.getByRole('table', {name: /structured error log entries/i});
    expect(within(logTable).getByText('ERR_VALIDATION_INPUT')).toBeInTheDocument();
  });

  it('adds a valid book to the catalog and updates metrics', async () => {
    const user = userEvent.setup();
    render(<App />);

    const form = screen.getByRole('form', {name: /add new book to catalog/i});
    await user.type(within(form).getByLabelText(/book title/i), 'Grid Systems in Graphic Design');
    await user.type(within(form).getByLabelText(/author/i), 'Josef Muller-Brockmann');
    await user.selectOptions(within(form).getByLabelText(/genre/i), 'Art & Design');
    await user.type(within(form).getByLabelText(/isbn/i), '978-0-134-68599-1');
    const copyInput = within(form).getByLabelText(/copy count/i);
    await user.clear(copyInput);
    await user.type(copyInput, '4');

    await user.click(within(form).getByRole('button', {name: /add to catalog/i}));

    expect(screen.getByRole('heading', {name: 'Grid Systems in Graphic Design'})).toBeInTheDocument();
    expect(screen.getByText(/showing 7 of 7 titles/i)).toBeInTheDocument();
  });

  it('supports catalog filtering, loan/return actions, and error log test recovery + clear', async () => {
    const user = userEvent.setup();
    render(<App />);

    const searchInput = screen.getByLabelText(/search catalog by title, author, or isbn/i);
    await user.type(searchInput, 'Algorithmic');
    expect(screen.getByText(/showing 1 of 6 titles/i)).toBeInTheDocument();

    const card = screen.getByText('Foundations of Algorithmic Typography').closest('article')!;
    expect(within(card).getByText(/available: 5 of 5 copies/i)).toBeInTheDocument();

    await user.click(within(card).getByRole('button', {name: /loan copy/i}));
    expect(within(card).getByText(/available: 4 of 5 copies/i)).toBeInTheDocument();

    await user.click(within(card).getByRole('button', {name: /return copy/i}));
    expect(within(card).getByText(/available: 5 of 5 copies/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: /test error recovery/i}));
    expect(screen.getByText('ERR_RECOVERY_PARSE_TEST')).toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: /clear log/i}));
    expect(screen.getByText(/no errors recorded/i)).toBeInTheDocument();
  });
});
