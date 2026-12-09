import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import App from '../src/App';
import { api, authStorage } from '../src/api/client';
import { renderPage, fillFields } from './helpers';
import { flight, user, staff, apiError } from './fixtures';

vi.mock('../src/api/client', () => ({
  api: { get: vi.fn(), post: vi.fn() },
  authStorage: { getToken: vi.fn(), setToken: vi.fn(), clearToken: vi.fn() },
}));
function bootstrap(account = null, token = account ? 'fake-token' : null) {
  authStorage.getToken.mockReturnValue(token);
  api.get.mockImplementation(async url => {
    if (url === '/users/auth/user/') return { data: account };
    if (url === '/flight/flights/') return { data: { results: [flight] } };
    throw new Error(`Unexpected API: ${url}`);
  });
}
async function openMenu(actor) { await actor.click(screen.getByRole('button', { name: 'Auth' })); }

describe('Application routing and session lifecycle', () => {
  it('loads flights for guests and shows guest navigation', async () => {
    bootstrap(); const { actor } = renderPage(<App />); expect(await screen.findByText('FL100')).toBeInTheDocument();
    await openMenu(actor); expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Staff Panel' })).not.toBeInTheDocument();
    expect(api.get).toHaveBeenCalledExactlyOnceWith('/flight/flights/');
  });
  it.each(['/profile', '/my-reservations'])('redirects guest from %s', async path => {
    bootstrap(); renderPage(<App />, path); expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/flight/flights/'));
  });
  it('redirects guest from staff page', async () => {
    bootstrap(); renderPage(<App />, '/staff/flights'); expect(await screen.findByText('FL100')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Staff Flight Management' })).not.toBeInTheDocument();
  });
  it('restores session and exposes staff navigation only for staff', async () => {
    bootstrap(staff); const { actor } = renderPage(<App />); await screen.findByText('FL100'); await openMenu(actor);
    expect(screen.getByRole('link', { name: 'Staff Panel' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All Reservations' })).toBeInTheDocument();
    await actor.click(screen.getByRole('link', { name: 'Staff Panel' }));
    expect(await screen.findByRole('heading', { name: 'Staff Flight Management' })).toBeInTheDocument();
    await screen.findByText('FL100');
  });
  it('hides staff navigation for ordinary user', async () => {
    bootstrap(user); const { actor } = renderPage(<App />); await screen.findByText('FL100'); await openMenu(actor);
    expect(screen.getByRole('link', { name: 'My Reservations' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Staff Panel' })).not.toBeInTheDocument();
  });
  it('clears invalid saved token and still fetches public flights', async () => {
    bootstrap(null, 'expired-token'); api.get.mockRejectedValueOnce(apiError({ detail: 'Invalid token' }));
    const { actor } = renderPage(<App />); await screen.findByText('FL100'); await openMenu(actor);
    expect(authStorage.clearToken).toHaveBeenCalledTimes(1); expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
  });
  it('stores token on login and displays authenticated navigation', async () => {
    bootstrap(); api.post.mockResolvedValue({ data: { key: 'new-test-token', user } });
    const { actor } = renderPage(<App />); await screen.findByText('FL100'); await openMenu(actor);
    await actor.click(screen.getByRole('link', { name: 'Login' })); await fillFields(actor, { Username: 'traveller', Password: 'fake-password' });
    await actor.click(screen.getByRole('button', { name: 'Login' })); await screen.findByText('FL100');
    await waitFor(() => expect(authStorage.setToken).toHaveBeenCalledExactlyOnceWith('new-test-token'));
    await openMenu(actor); expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
  });
  it('clears local token even when logout API fails', async () => {
    bootstrap(user); api.post.mockRejectedValue(new Error('Network error')); const { actor } = renderPage(<App />);
    await screen.findByText('FL100'); await openMenu(actor); await actor.click(screen.getByRole('button', { name: 'Logout' }));
    await waitFor(() => expect(authStorage.clearToken).toHaveBeenCalledTimes(1));
    await openMenu(actor); expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
  });
  it('closes authentication menu on outside click', async () => {
    bootstrap(); const { actor } = renderPage(<App />); await screen.findByText('FL100'); await openMenu(actor);
    await actor.click(screen.getByRole('heading', { name: 'Flights' })); expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument();
  });
  it('renders backend flight error', async () => {
    bootstrap(); api.get.mockRejectedValueOnce(apiError({ detail: 'Service unavailable' })); renderPage(<App />);
    expect(await screen.findByText('Service unavailable')).toBeInTheDocument();
  });
});
