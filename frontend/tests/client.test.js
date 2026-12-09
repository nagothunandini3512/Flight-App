import { describe, it, expect, vi } from 'vitest';
import { api, authStorage } from '../src/api/client';

// Real Axios request interceptor, but an in-memory adapter prevents all network traffic.
function adapter() {
  return vi.fn(async config => ({ data: {}, status: 200, statusText: 'OK', headers: {}, config }));
}

describe('API client authentication', () => {
  it('stores, retrieves and removes session token', () => {
    expect(authStorage.getToken()).toBeNull(); authStorage.setToken('fake-test-token');
    expect(authStorage.getToken()).toBe('fake-test-token'); authStorage.clearToken(); expect(authStorage.getToken()).toBeNull();
  });
  it('adds token to authenticated requests', async () => {
    authStorage.setToken('fake-test-token'); const transport = adapter(); await api.get('/flight/flights/', { adapter: transport });
    expect(transport.mock.calls[0][0].headers.get('Authorization')).toBe('Token fake-test-token');
  });
  it('does not attach authorization for guest requests', async () => {
    const transport = adapter(); await api.get('/flight/flights/', { adapter: transport });
    expect(transport.mock.calls[0][0].headers.get('Authorization')).toBeUndefined();
  });
  it('does not reuse a token after logout', async () => {
    const transport = adapter(); authStorage.setToken('fake-test-token'); await api.get('/flight/flights/', { adapter: transport });
    authStorage.clearToken(); await api.get('/flight/flights/', { adapter: transport });
    expect(transport.mock.calls[1][0].headers.get('Authorization')).toBeUndefined();
  });
});
