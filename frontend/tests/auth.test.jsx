import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import LoginPage from '../src/pages/LoginPage';
import RegisterPage from '../src/pages/RegisterPage';
import ProfilePage from '../src/pages/ProfilePage';
import { api } from '../src/api/client';
import { renderPage, fillFields } from './helpers';
import { user, apiError } from './fixtures';

vi.mock('../src/api/client', () => ({ api: { post: vi.fn() } }));
const credentials = { Username: 'traveller', Password: 'test-password-123' };
function loginPage(onLogin = vi.fn()) {
  return renderPage(<Routes><Route path="/login" element={<LoginPage onLogin={onLogin} />} /><Route path="/" element={<h2>Home destination</h2>} /></Routes>, '/login');
}
function registerPage() {
  return renderPage(<Routes><Route path="/register" element={<RegisterPage />} /><Route path="/login" element={<h2>Login destination</h2>} /></Routes>, '/register');
}
const registration = { Username: 'traveller', 'First Name': 'Test', 'Last Name': 'User', Email: 'traveller@example.test', Password: 'test-password-123', 'Password Again': 'test-password-123' };
const passwordChange = { 'Old Password': 'old-test-password', 'New Password': 'new-test-password', 'New Password Again': 'new-test-password' };

describe('Login', () => {
  it('submits credentials, invokes callback and redirects', async () => {
    const onLogin = vi.fn(); const response = { key: 'fake-token', user };
    api.post.mockResolvedValue({ data: response });
    const { actor } = loginPage(onLogin);
    await fillFields(actor, credentials);
    await actor.click(screen.getByRole('button', { name: 'Login' }));
    expect(await screen.findByText('Home destination')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/users/auth/login/', { username: credentials.Username, password: credentials.Password });
    expect(onLogin).toHaveBeenCalledExactlyOnceWith(response);
  });
  it('shows error and allows retry on rejection', async () => {
    api.post.mockRejectedValue(apiError({ detail: 'Invalid credentials' }));
    const onLogin = vi.fn(); const { actor } = loginPage(onLogin);
    await fillFields(actor, credentials);
    await actor.click(screen.getByRole('button', { name: 'Login' }));
    expect(await screen.findByText('Login basarisiz. Kullanici bilgilerini kontrol et.')).toBeInTheDocument();
    expect(onLogin).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled();
  });
  it('blocks incomplete form submission', async () => {
    const { actor } = loginPage();
    await actor.click(screen.getByRole('button', { name: 'Login' }));
    expect(api.post).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Username')).toBeInvalid();
  });
  it('disables submit while request is pending', async () => {
    let resolve; api.post.mockReturnValue(new Promise(r => { resolve = r; }));
    const { actor } = loginPage(); await fillFields(actor, credentials);
    await actor.click(screen.getByRole('button', { name: 'Login' }));
    expect(screen.getByRole('button', { name: 'Giris yapiliyor...' })).toBeDisabled();
    resolve({ data: { key: 'fake-token' } });
    expect(await screen.findByText('Home destination')).toBeInTheDocument();
  });
});

describe('Registration', () => {
  it('submits all fields and redirects to login', async () => {
    api.post.mockResolvedValue({ data: {} }); const { actor } = registerPage();
    await fillFields(actor, registration); await actor.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByText('Login destination')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/users/register/', { username: registration.Username, first_name: 'Test', last_name: 'User', email: registration.Email, password: registration.Password, password2: registration['Password Again'] });
  });
  it('shows failure without navigating', async () => {
    api.post.mockRejectedValue(apiError({ username: ['Already exists'] })); const { actor } = registerPage();
    await fillFields(actor, registration); await actor.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByText('Register basarisiz. Alanlari kontrol et.')).toBeInTheDocument();
    expect(screen.queryByText('Login destination')).not.toBeInTheDocument();
  });
});

describe('Profile password change', () => {
  it('renders user info and clears password fields after success', async () => {
    api.post.mockResolvedValue({ data: {} }); const { actor } = renderPage(<ProfilePage user={user} />);
    expect(screen.getByText(user.email)).toBeInTheDocument();
    await fillFields(actor, passwordChange); await actor.click(screen.getByRole('button', { name: 'Change Password' }));
    expect(await screen.findByText('Sifre basariyla degistirildi.')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/users/auth/password/change/', { old_password: passwordChange['Old Password'], new_password1: passwordChange['New Password'], new_password2: passwordChange['New Password Again'] });
    expect(screen.getByLabelText('Old Password')).toHaveValue('');
    expect(screen.getByLabelText('New Password')).toHaveValue('');
  });
  it('normalizes field errors and permits retry', async () => {
    api.post.mockRejectedValue(apiError({ old_password: ['Incorrect password'] }));
    const { actor } = renderPage(<ProfilePage user={user} />);
    await fillFields(actor, passwordChange); await actor.click(screen.getByRole('button', { name: 'Change Password' }));
    expect(await screen.findByText('old_password: Incorrect password')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Change Password' })).toBeEnabled());
  });
});
