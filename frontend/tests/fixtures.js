export const flight = {
  id: 42, flight_number: 'FL100', operation_airlines: 'Test Airlines',
  departure_city: 'Delhi', arrival_city: 'Hyderabad',
  date_of_departure: '2030-06-10', estimated_time_of_departure: '09:30',
};
export const passenger = {
  first_name: 'Test', last_name: 'Passenger', email: 'passenger@example.test',
  phone_number: '9876543210',
};
export const user = {
  id: 7, username: 'traveller', first_name: 'Test', last_name: 'User',
  email: 'traveller@example.test', is_staff: false,
};
export const staff = { ...user, is_staff: true };
export const reservation = {
  id: 101, flight_id: 42, flight: 'FL100', user: 'traveller', passenger: [passenger],
};
export const apiError = (data) => ({ response: { data } });
