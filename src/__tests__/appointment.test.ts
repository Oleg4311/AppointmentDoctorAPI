// Libs
import supertest from 'supertest';
import mongoose from "mongoose";
import moment from "moment";
import dotenv from "dotenv";

dotenv.config();

// App
import app from "../index";

const server = supertest.agent(app);

// Models
import UserModel from "../model/Users";
import DoctorModel from "../model/Doctors";

// Interfaces
import {IUsers} from 'interfaces/IUsers';
import {IDoctors} from "../interfaces/IDoctors";

describe('POST Doctor appointment Endpoint', () => {
  let user: IUsers & mongoose.Document;
  let doctor: IDoctors & mongoose.Document;

  beforeAll(async () => {
    await mongoose.connect(`${process.env.DB}`);

    const date = new Date();
    date.setHours(date.getHours() + 1);
    date.setSeconds(0);
    date.setMilliseconds(0);

    user = await UserModel.create({name: 'John', phone: '+380123456789'});
    doctor = await DoctorModel.create({name: 'John', spec: 'therapist', slots: [date]});

  });

  afterAll(async () => {
    await UserModel.findOneAndDelete({_id: user._id});
    await DoctorModel.findOneAndDelete({_id: doctor._id});

    await mongoose.connection.close();

  });

  it('should return error format message', async () => {
    const IncorrectFormatDate = {
      user_id: user._id,
      doctor_id: doctor._id,
      slot: "123"
    };

    const resp = await server.post('/appointment').send(IncorrectFormatDate);

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('Please enter correct date or time. Format date/time (yyyy-mm-dd hh:mm)');

  });

  it('should return error user message', async () => {
    const IncorrectUser = {
      user_id: "5fc8e3c26150843ab8021191",
      doctor_id: doctor._id,
      slot: "2020-12-05 10:00"
    };

    const resp = await server.post('/appointment').send(IncorrectUser);

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('User not found!');

  });

  it('should return error doctor message', async () => {
    const IncorrectUser = {
      user_id: user._id,
      doctor_id: "5fc66d5b1cd74122a4ef0000",
      slot: "2020-12-05 10:00"
    };

    const resp = await server.post('/appointment').send(IncorrectUser);

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('Doctor not found!');

  });

  it('should return error date/time message', async () => {
    const IncorrectDateTime = {
      user_id: user._id,
      doctor_id: doctor._id,
      slot: "2020-12-05 10:00"
    };

    const resp = await server.post('/appointment').send(IncorrectDateTime);

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(typeof resp.body.message).toBe('string');

  });

  it('should book a slot only once', async () => {
    const date = new Date();
    date.setHours(date.getHours() + 3, 0, 0, 0);
    await DoctorModel.updateOne({_id: doctor._id}, {$push: {slots: date}});
    const data = {user_id: user._id, doctor_id: doctor._id, slot: moment(date).format('YYYY-MM-DD HH:mm')};

    const results = await Promise.all([1, 2, 3].map(() => server.post('/appointment').send(data)));

    expect(results.map(r => r.status).sort()).toEqual([201, 400, 400]);

  });

  it('should return successful', async () => {
    const CorrectData = {
      user_id: user._id,
      doctor_id: doctor._id,
      slot: moment(doctor.slots[0]).format('YYYY-MM-DD HH:mm')
    };

    const resp = await server.post('/appointment').send(CorrectData);

    expect(resp.status).toBe(201);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe(`You were booked to the doctor: ${doctor.name}. Have a good day!`);

    const checkDocDate = await DoctorModel.findOne({_id: doctor.id, slots: doctor.slots[0]});
    expect(checkDocDate).toBeFalsy();

  });
});
