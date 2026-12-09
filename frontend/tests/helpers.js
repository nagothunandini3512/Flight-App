import { createElement } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';

export function renderPage(element, path = '/') {
  return { ...render(createElement(MemoryRouter, { initialEntries: [path] }, element)), actor: userEvent.setup() };
}

export async function fillFields(actor, entries) {
  for (const [label, value] of Object.entries(entries)) {
    const input = screen.getByLabelText(label, { exact: true });
    await actor.clear(input);
    if (value) await actor.type(input, value);
  }
}
export function fillPassenger(actor, passenger) {
  return fillFields(actor, {
    'First Name': passenger.first_name, 'Last Name': passenger.last_name,
    Email: passenger.email, 'Phone Number': passenger.phone_number,
  });
}
