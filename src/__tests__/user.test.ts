// Libs
import supertest from 'supertest';
import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

// App
import app from "../index";
const server = supertest.agent(app);

// Model
import UserModel from "../model/Users";

// Test data.
const user = {
  name: 'John',
  phone: '+380123456789'
};

describe('POST USER Endpoint', () => {
  beforeAll(async () => {
    await mongoose.connect(`${process.env.DB}`);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  it('should return error phone message', async () => {
    const errorPhone = {
      name: 'John',
      phone: '+38012345678912'
    };

    const resp = await server.post('/user').send(errorPhone);

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('Please enter correct phone!');

  });

  it('should return error phone message for a non-phone or missing value', async () => {
    for (const phone of ['abc', undefined]) {
      const resp = await server.post('/user').send({name: 'John', phone});

      expect(resp.status).toBe(400);
      expect(resp.body.message).toBe('Please enter correct phone!');
    }

  });

  it('should return message about user creation', async () => {

    const resp = await server.post('/user').send(user);

    expect(resp.status).toBe(201);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('User has been created!');

  });

  it('should return error user message', async () => {
    const resp = await server.post('/user').send(user);

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('User already exist!');

  });

  it('should return false. Delete test user', async () => {
    await UserModel.findOneAndDelete({phone: user.phone});

    const userData = await UserModel.findOne({phone: user.phone});
    expect(userData).toBeFalsy();

  });
});
