const { expect } = require('chai');
const { request } = require('./api');

const userShape = (user) => {
  expect(user).to.have.all.keys('id', 'name', 'email', 'gender', 'status');
  expect(user.id).to.be.a('number');
  expect(user.name).to.be.a('string');
  expect(user.email).to.match(/^\S+@\S+$/);
  expect(user.gender).to.be.oneOf(['male', 'female']);
  expect(user.status).to.be.oneOf(['active', 'inactive']);
};

describe('GET public resources', () => {
  describe('/users', () => {
    it('returns a list of users', async () => {
      const res = await request('GET', '/users');

      expect(res.status).to.equal(200);
      expect(res.headers.get('content-type')).to.include('application/json');
      expect(res.body).to.be.an('array').that.is.not.empty;
      res.body.forEach(userShape);
    });

    it('respects the per_page parameter', async () => {
      const res = await request('GET', '/users?per_page=5');

      expect(res.status).to.equal(200);
      expect(res.body).to.have.lengthOf(5);
    });

    it('returns different users on different pages', async () => {
      const first = await request('GET', '/users?per_page=3&page=1');
      const second = await request('GET', '/users?per_page=3&page=2');

      const firstIds = first.body.map((u) => u.id);
      const secondIds = second.body.map((u) => u.id);
      expect(firstIds.filter((id) => secondIds.includes(id))).to.be.empty;
    });

    it('exposes pagination headers', async () => {
      const res = await request('GET', '/users?per_page=10');

      expect(res.headers.get('x-pagination-limit')).to.equal('10');
      expect(Number(res.headers.get('x-pagination-total'))).to.be.above(0);
      expect(Number(res.headers.get('x-pagination-pages'))).to.be.above(0);
    });

    it('filters users by gender', async () => {
      const res = await request('GET', '/users?gender=female&per_page=10');

      expect(res.status).to.equal(200);
      expect(res.body).to.not.be.empty;
      res.body.forEach((user) => expect(user.gender).to.equal('female'));
    });

    it('filters users by status', async () => {
      const res = await request('GET', '/users?status=inactive&per_page=10');

      expect(res.status).to.equal(200);
      expect(res.body).to.not.be.empty;
      res.body.forEach((user) => expect(user.status).to.equal('inactive'));
    });

    it('returns an empty list when nothing matches the filter', async () => {
      const res = await request('GET', '/users?email=nobody_at_all_zzzz@example.com');

      expect(res.status).to.equal(200);
      expect(res.body).to.deep.equal([]);
    });
  });

  describe('/users/:id', () => {
    it('returns a single user', async () => {
      const list = await request('GET', '/users?per_page=1');
      const expected = list.body[0];

      const res = await request('GET', `/users/${expected.id}`);

      expect(res.status).to.equal(200);
      userShape(res.body);
      expect(res.body).to.deep.equal(expected);
    });

    it('returns 404 for a user that does not exist', async () => {
      const res = await request('GET', '/users/1');

      expect(res.status).to.equal(404);
      expect(res.body).to.deep.equal({ message: 'Resource not found' });
    });
  });

  describe('/posts', () => {
    it('returns a list of posts', async () => {
      const res = await request('GET', '/posts?per_page=5');

      expect(res.status).to.equal(200);
      expect(res.body).to.have.lengthOf(5);
      res.body.forEach((post) => {
        expect(post).to.have.all.keys('id', 'user_id', 'title', 'body');
        expect(post.id).to.be.a('number');
        expect(post.user_id).to.be.a('number');
        expect(post.title).to.be.a('string').that.is.not.empty;
      });
    });

    it('returns a single post', async () => {
      const list = await request('GET', '/posts?per_page=1');

      const res = await request('GET', `/posts/${list.body[0].id}`);

      expect(res.status).to.equal(200);
      expect(res.body).to.deep.equal(list.body[0]);
    });
  });

  describe('/comments', () => {
    it('returns a list of comments', async () => {
      const res = await request('GET', '/comments?per_page=5');

      expect(res.status).to.equal(200);
      expect(res.body).to.have.lengthOf(5);
      res.body.forEach((comment) => {
        expect(comment).to.have.all.keys('id', 'post_id', 'name', 'email', 'body');
        expect(comment.post_id).to.be.a('number');
      });
    });
  });

  describe('/todos', () => {
    it('returns a list of todos', async () => {
      const res = await request('GET', '/todos?per_page=5');

      expect(res.status).to.equal(200);
      expect(res.body).to.have.lengthOf(5);
      res.body.forEach((todo) => {
        expect(todo).to.have.all.keys('id', 'user_id', 'title', 'due_on', 'status');
        expect(todo.status).to.be.oneOf(['pending', 'completed']);
      });
    });
  });

  describe('unknown resources', () => {
    it('returns 404 for an unknown endpoint', async () => {
      const res = await request('GET', '/nothing-here');

      expect(res.status).to.equal(404);
    });
  });
});
