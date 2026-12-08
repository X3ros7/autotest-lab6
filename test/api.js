const BASE = 'https://gorest.co.in/public/v2';

const request = async (method, path, { body, token } = {}) => {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const text = await response.text();
  return {
    status: response.status,
    headers: response.headers,
    body: text ? JSON.parse(text) : null
  };
};

const token = () => {
  if (!process.env.GOREST_TOKEN) {
    throw new Error('Set the GOREST_TOKEN environment variable');
  }
  return process.env.GOREST_TOKEN;
};

const uniqueEmail = () => `lab6_${Date.now()}_${Math.floor(Math.random() * 1e6)}@example.com`;

const newUser = (overrides = {}) => ({
  name: 'Lab Six',
  email: uniqueEmail(),
  gender: 'male',
  status: 'active',
  ...overrides
});

module.exports = { request, token, newUser, uniqueEmail };
