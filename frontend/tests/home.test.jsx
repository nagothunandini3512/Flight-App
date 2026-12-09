import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import HomePage from '../src/pages/HomePage';
import { api } from '../src/api/client';
import { renderPage, fillPassenger } from './helpers';
import { flight, passenger, user, apiError } from './fixtures';

vi.mock('../src/api/client', () => ({ api: { post: vi.fn() } }));
function home(props = {}) { return renderPage(<HomePage flights={[flight]} loading={false} error="" user={user} {...props} />); }
async function open(actor) { await actor.click(screen.getByRole('button', { name: 'Reserve' })); }

describe('Flight listing and booking', () => {
  it('shows flight information and detail link to guest without reserve action', () => {
    home({ user: null }); expect(screen.getByText('FL100')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Details' })).toHaveAttribute('href', '/flights/42');
    expect(screen.queryByRole('button', { name: 'Reserve' })).not.toBeInTheDocument();
  });
  it('shows empty state', () => { home({ flights: [] }); expect(screen.getByText('Kayit bulunamadi.')).toBeInTheDocument(); });
  it('hides table while loading', () => { home({ loading: true }); expect(screen.queryByRole('table')).not.toBeInTheDocument(); });
  it('shows backend error rather than table', () => { home({ error: 'Backend unavailable' }); expect(screen.getByText('Backend unavailable')).toBeInTheDocument(); expect(screen.queryByRole('table')).not.toBeInTheDocument(); });
  it('adds and removes passengers and closes modal without a request', async () => {
    const { actor } = home(); await open(actor);
    await actor.click(screen.getByRole('button', { name: /add passenger/i }));
    expect(screen.getByRole('heading', { name: 'Passenger 2' })).toBeInTheDocument();
    await actor.click(screen.getAllByRole('button', { name: 'Remove' })[1]);
    expect(screen.queryByRole('heading', { name: 'Passenger 2' })).not.toBeInTheDocument();
    await actor.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('button', { name: 'Create Reservation' })).not.toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });
  it('creates reservation with numeric flight ID and trimmed phone', async () => {
    api.post.mockResolvedValue({ data: {} }); const { actor } = home(); await open(actor);
    await fillPassenger(actor, { ...passenger, phone_number: ` ${passenger.phone_number} ` });
    await actor.click(screen.getByRole('button', { name: 'Create Reservation' }));
    expect(await screen.findByText('Reservation basariyla olusturuldu.')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/flight/reservations/', { flight_id: 42, passenger: [passenger] });
    expect(screen.getByLabelText('First Name')).toHaveValue('');
  });
  it('displays backend validation errors', async () => {
    api.post.mockRejectedValue(apiError({ flight_id: ['No seats available'] })); const { actor } = home(); await open(actor);
    await fillPassenger(actor, passenger); await actor.click(screen.getByRole('button', { name: 'Create Reservation' }));
    expect(await screen.findByText('flight_id: No seats available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create Reservation' })).toBeEnabled();
  });
});
