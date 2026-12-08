const { expect } = require('chai');
const { request, token, newUser, uniqueEmail } = require('./api');

describe('Users: authorisation', () => {
  it('rejects POST without a token', async () => {
    const res = await request('POST', '/users', { body: newUser() });

    expect(res.status).to.equal(401);
    expect(res.body).to.deep.equal({ message: 'Authentication failed' });
  });

  it('rejects POST with an invalid token', async () => {
    const res = await request('POST', '/users', { body: newUser(), token: 'invalid-token' });

    expect(res.status).to.equal(401);
  });

  it('rejects DELETE without a token', async () => {
    const list = await request('GET', '/users?per_page=1');

    const res = await request('DELETE', `/users/${list.body[0].id}`);

    expect(res.status).to.equal(401);
    const still = await request('GET', `/users/${list.body[0].id}`);
    expect(still.status).to.equal(200);
  });
});

describe('Users: create, read, update, delete', () => {
  const created = [];

  const createUser = async (overrides) => {
    const res = await request('POST', '/users', { body: newUser(overrides), token: token() });
    if (res.status === 201) created.push(res.body.id);
    return res;
  };

  after(async () => {
    for (const id of created) {
      await request('DELETE', `/users/${id}`, { token: token() });
    }
  });

  describe('POST /users', () => {
    it('creates a user and returns it with an id', async () => {
      const payload = newUser({ name: 'Created Lab User' });

      const res = await request('POST', '/users', { body: payload, token: token() });
      created.push(res.body.id);

      expect(res.status).to.equal(201);
      expect(res.body.id).to.be.a('number');
      expect(res.body).to.include(payload);
    });

    it('makes the created user available through GET', async () => {
      const post = await createUser({ name: 'Readable User' });

      const res = await request('GET', `/users/${post.body.id}`, { token: token() });

      expect(res.status).to.equal(200);
      expect(res.body).to.deep.equal(post.body);
    });

    it('returns 422 when the required fields are missing', async () => {
      const res = await request('POST', '/users', { body: {}, token: token() });

      expect(res.status).to.equal(422);
      const fields = res.body.map((e) => e.field);
      expect(fields).to.include.members(['name', 'email', 'gender', 'status']);
      res.body.forEach((e) => expect(e.message).to.be.a('string').that.is.not.empty);
    });

    it('returns 422 for an invalid e-mail address', async () => {
      const res = await request('POST', '/users', {
        body: newUser({ email: 'not-an-email' }),
        token: token()
      });

      expect(res.status).to.equal(422);
      expect(res.body).to.deep.include({ field: 'email', message: 'is invalid' });
    });

    it('returns 422 for an unsupported gender', async () => {
      const res = await request('POST', '/users', {
        body: newUser({ gender: 'robot' }),
        token: token()
      });

      expect(res.status).to.equal(422);
      expect(res.body.map((e) => e.field)).to.include('gender');
    });

    it('returns 422 when the e-mail is already taken', async () => {
      const email = uniqueEmail();
      await createUser({ email });

      const res = await request('POST', '/users', { body: newUser({ email }), token: token() });

      expect(res.status).to.equal(422);
      expect(res.body).to.deep.include({ field: 'email', message: 'has already been taken' });
    });
  });

  describe('PUT /users/:id', () => {
    it('replaces the user data', async () => {
      const user = await createUser();
      const update = { name: 'Updated Name', email: uniqueEmail(), gender: 'female', status: 'inactive' };

      const res = await request('PUT', `/users/${user.body.id}`, { body: update, token: token() });

      expect(res.status).to.equal(200);
      expect(res.body).to.deep.equal({ id: user.body.id, ...update });

      const check = await request('GET', `/users/${user.body.id}`, { token: token() });
      expect(check.body).to.deep.equal({ id: user.body.id, ...update });
    });

    it('returns 404 for a user that does not exist', async () => {
      const res = await request('PUT', '/users/1', { body: newUser(), token: token() });

      expect(res.status).to.equal(404);
    });
  });

  describe('PATCH /users/:id', () => {
    it('changes only the supplied fields', async () => {
      const user = await createUser({ name: 'Before Patch', status: 'active' });

      const res = await request('PATCH', `/users/${user.body.id}`, {
        body: { status: 'inactive' },
        token: token()
      });

      expect(res.status).to.equal(200);
      expect(res.body).to.deep.equal({ ...user.body, status: 'inactive' });
    });

    it('returns 422 for an invalid value', async () => {
      const user = await createUser();

      const res = await request('PATCH', `/users/${user.body.id}`, {
        body: { status: 'sleeping' },
        token: token()
      });

      expect(res.status).to.equal(422);
      expect(res.body.map((e) => e.field)).to.include('status');
    });
  });

  describe('DELETE /users/:id', () => {
    it('deletes the user and it can no longer be fetched', async () => {
      const user = await createUser();

      const del = await request('DELETE', `/users/${user.body.id}`, { token: token() });
      const get = await request('GET', `/users/${user.body.id}`, { token: token() });

      expect(del.status).to.equal(204);
      expect(del.body).to.equal(null);
      expect(get.status).to.equal(404);
    });

    it('returns 404 when the user is already deleted', async () => {
      const user = await createUser();
      await request('DELETE', `/users/${user.body.id}`, { token: token() });

      const res = await request('DELETE', `/users/${user.body.id}`, { token: token() });

      expect(res.status).to.equal(404);
    });
  });
});
