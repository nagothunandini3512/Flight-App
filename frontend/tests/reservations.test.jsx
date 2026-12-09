import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { Routes, Route } from 'react-router-dom';
import FlightDetailPage from '../src/pages/FlightDetailPage';
import MyReservationsPage from '../src/pages/MyReservationsPage';
import { api } from '../src/api/client';
import { renderPage, fillPassenger } from './helpers';
import { flight, passenger, user, staff, reservation, apiError } from './fixtures';

vi.mock('../src/api/client', () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
function details(account = user, rows = [reservation]) {
  api.get.mockImplementation(async url => {
    if (url === '/flight/flights/42/') return { data: flight };
    if (url === '/flight/reservations/') return { data: { results: rows } };
    throw new Error(`Unexpected API: ${url}`);
  });
  return renderPage(<Routes><Route path="/flights/:id" element={<FlightDetailPage user={account} />} /></Routes>, '/flights/42');
}
async function loaded() { await screen.findByRole('heading', { name: /FL100/ }); }

describe('Flight details', () => {
  it('shows details to anonymous user without fetching reservations', async () => {
    details(null); await loaded(); expect(screen.getByText('Reservation detaylari icin login olmalisin.')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledExactlyOnceWith('/flight/flights/42/');
  });
  it('filters reservations for selected flight', async () => {
    details(user, [reservation, { ...reservation, id: 999, flight_id: 43 }]); await loaded();
    expect(await screen.findByText('101')).toBeInTheDocument(); expect(screen.queryByText('999')).not.toBeInTheDocument();
  });
  it('creates and refreshes reservations', async () => {
    api.post.mockResolvedValue({ data: {} }); const { actor } = details(user, []); await loaded();
    await fillPassenger(actor, passenger); await actor.click(screen.getByRole('button', { name: 'Create Reservation' }));
    expect(await screen.findByText('Reservation basariyla olusturuldu.')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/flight/reservations/', { flight_id: 42, passenger: [passenger] });
    await waitFor(() => expect(api.get.mock.calls.filter(([url]) => url === '/flight/reservations/')).toHaveLength(2));
  });
  it('edits existing reservation using PUT', async () => {
    api.put.mockResolvedValue({ data: {} }); const { actor } = details(); await loaded();
    await actor.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(screen.getByLabelText('First Name')).toHaveValue('Test');
    await actor.clear(screen.getByLabelText('First Name')); await actor.type(screen.getByLabelText('First Name'), 'Updated');
    await actor.click(screen.getByRole('button', { name: 'Update Reservation' }));
    expect(await screen.findByText('Reservation basariyla guncellendi.')).toBeInTheDocument();
    expect(api.put).toHaveBeenCalledExactlyOnceWith('/flight/reservations/101/', { flight_id: 42, passenger: [{ ...passenger, first_name: 'Updated' }] });
  });
  it('cancels edit without mutating API', async () => {
    const { actor } = details(); await loaded(); await actor.click(await screen.findByRole('button', { name: 'Edit' }));
    await actor.click(screen.getByRole('button', { name: 'Cancel' })); expect(screen.getByLabelText('First Name')).toHaveValue(''); expect(api.put).not.toHaveBeenCalled();
  });
  it.each([false, true])('honors delete confirmation (%s)', async confirmed => {
    vi.spyOn(window, 'confirm').mockReturnValue(confirmed); api.delete.mockResolvedValue({ data: {} });
    const { actor } = details(); await loaded(); await actor.click(await screen.findByRole('button', { name: 'Delete' }));
    if (confirmed) { expect(await screen.findByText('Reservation silindi.')).toBeInTheDocument(); expect(api.delete).toHaveBeenCalledExactlyOnceWith('/flight/reservations/101/'); }
    else expect(api.delete).not.toHaveBeenCalled();
  });
  it('shows flight fetch failure', async () => {
    api.get.mockRejectedValue(apiError({ detail: 'Flight not found' }));
    renderPage(<Routes><Route path="/flights/:id" element={<FlightDetailPage user={null} />} /></Routes>, '/flights/42');
    expect(await screen.findByText('Flight not found')).toBeInTheDocument();
  });
});

describe('Reservation listing', () => {
  it.each([[false, '/flight/reservations/?mine=1'], [true, '/flight/reservations/']])('loads correct endpoint for staff=%s', async (isStaffView, endpoint) => {
    api.get.mockResolvedValue({ data: { results: [reservation] } }); renderPage(<MyReservationsPage isStaffView={isStaffView} user={isStaffView ? staff : user} />);
    expect(await screen.findByText('Test Passenger')).toBeInTheDocument(); expect(api.get).toHaveBeenCalledExactlyOnceWith(endpoint);
    expect(screen.getByRole('link', { name: 'Go to Flight' })).toHaveAttribute('href', '/flights/42');
  });
  it('renders empty results', async () => { api.get.mockResolvedValue({ data: [] }); renderPage(<MyReservationsPage user={user} />); expect(await screen.findByText('Reservation bulunamadi.')).toBeInTheDocument(); });
  it('renders API failure', async () => { api.get.mockRejectedValue(apiError({ detail: 'Access denied' })); renderPage(<MyReservationsPage user={user} />); expect(await screen.findByText('Access denied')).toBeInTheDocument(); });
});
