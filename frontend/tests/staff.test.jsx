import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import StaffFlightsPage from '../src/pages/StaffFlightsPage';
import { api } from '../src/api/client';
import { renderPage, fillFields } from './helpers';
import { flight, apiError } from './fixtures';

vi.mock('../src/api/client', () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
function staffPage(rows = [flight], callback = vi.fn()) {
  api.get.mockResolvedValue({ data: { results: rows } });
  return { ...renderPage(<StaffFlightsPage onFlightsChanged={callback} />), callback };
}
async function fillFlight(actor) {
  await fillFields(actor, { 'Flight Number': flight.flight_number, Airline: flight.operation_airlines, 'Departure City': flight.departure_city, 'Arrival City': flight.arrival_city });
  fireEvent.change(screen.getByLabelText('Departure Date'), { target: { value: flight.date_of_departure } });
  fireEvent.change(screen.getByLabelText('Departure Time'), { target: { value: flight.estimated_time_of_departure } });
}
const { id, ...payload } = flight;

describe('Staff flight management', () => {
  it('loads flight list', async () => { staffPage(); expect(await screen.findByText('FL100')).toBeInTheDocument(); expect(api.get).toHaveBeenCalledExactlyOnceWith('/flight/flights/'); });
  it('creates flight and refreshes list', async () => {
    api.post.mockResolvedValue({ data: flight }); const { actor, callback } = staffPage([]);
    await screen.findByText('Flight bulunamadi.'); await fillFlight(actor);
    await actor.click(screen.getByRole('button', { name: 'Create Flight' }));
    expect(await screen.findByText('Flight basariyla olusturuldu.')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/flight/flights/', payload);
    expect(callback).toHaveBeenCalledTimes(1);
  });
  it('updates flight using PUT', async () => {
    api.put.mockResolvedValue({ data: flight }); const { actor } = staffPage();
    await actor.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(screen.getByLabelText('Flight Number')).toHaveValue('FL100');
    await fillFields(actor, { Airline: 'Updated Airlines' }); await actor.click(screen.getByRole('button', { name: 'Update Flight' }));
    expect(await screen.findByText('Flight basariyla guncellendi.')).toBeInTheDocument();
    expect(api.put).toHaveBeenCalledExactlyOnceWith(`/flight/flights/${id}/`, { ...payload, operation_airlines: 'Updated Airlines' });
  });
  it('cancels editing without API mutation', async () => {
    const { actor } = staffPage(); await actor.click(await screen.findByRole('button', { name: 'Edit' }));
    await actor.click(screen.getByRole('button', { name: 'Cancel' })); expect(screen.getByLabelText('Flight Number')).toHaveValue(''); expect(api.put).not.toHaveBeenCalled();
  });
  it.each([false, true])('honors flight delete confirmation (%s)', async confirmed => {
    vi.spyOn(window, 'confirm').mockReturnValue(confirmed); api.delete.mockResolvedValue({ data: {} });
    const { actor } = staffPage(); await actor.click(await screen.findByRole('button', { name: 'Delete' }));
    if (confirmed) { expect(await screen.findByText('Flight silindi.')).toBeInTheDocument(); expect(api.delete).toHaveBeenCalledExactlyOnceWith(`/flight/flights/${id}/`); }
    else expect(api.delete).not.toHaveBeenCalled();
  });
  it('shows backend validation error on create', async () => {
    api.post.mockRejectedValue(apiError({ flight_number: ['Already exists'] })); const { actor } = staffPage([]);
    await screen.findByText('Flight bulunamadi.'); await fillFlight(actor); await actor.click(screen.getByRole('button', { name: 'Create Flight' }));
    expect(await screen.findByText('flight_number: Already exists')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create Flight' })).toBeEnabled();
  });
});
