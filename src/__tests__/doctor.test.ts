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
import {clearPastSlots} from "../utils/clearPastDate";
import {IDoctors} from "../interfaces/IDoctors";

describe('POST Doctor Endpoint', () => {
  let doctorId: string;

  beforeAll(async () => {
    await mongoose.connect(`${process.env.DB}`);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  it('should return error message(incorrect date)', async () => {
    const errorDoctorDate = {
      name: 'John',
      spec: 'therapist',
      slots: ['2020-12-3 10:00']
    };

    const resp = await server.post('/doctor').send(errorDoctorDate);

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('Doctor validation failed: slots: You entered a past date or wrong format date. Date format (yyyy-mm-dd hh:mm)');

  });

  it('should return error message array', async () => {
    const errorDoctorArray = {
      name: 'John',
      spec: 'therapist',
      slots: 'Hello'
    };

    const resp = await server.post('/doctor').send(errorDoctorArray);

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('Slots should be Array Date!');

  });

  it('should return successful message', async () => {
    const date = new Date();
    date.setHours(date.getHours() + 1);

    const doctor = {
      name: 'John',
      spec: 'therapist',
      slots: [date]
    };

    const resp = await server.post('/doctor').send(doctor);

    expect(resp.status).toBe(201);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body).toHaveProperty('id');
    expect(resp.body.message).toBe('Doctor has been created!');
    expect(typeof resp.body.id).toBe('string');

    doctorId = resp.body.id;

  });

  it('should return false. Delete test doctor', async () => {
    await DoctorModel.findOneAndDelete({_id: doctorId});

    const userData = await UserModel.findOne({_id: doctorId});
    expect(userData).toBeFalsy();

  });
});

describe("PUT Doctor Endpoint", () => {
  let doctor: IDoctors & mongoose.Document;

  beforeAll(async () => {
    await mongoose.connect(`${process.env.DB}`);

    const date = new Date();
    date.setHours(date.getHours() + 1);
    date.setSeconds(0);
    date.setMilliseconds(0);

    doctor = await DoctorModel.create({name: 'John', spec: 'therapist', slots: [date]});

  });

  afterAll(async () => {
    await DoctorModel.findOneAndDelete({_id: doctor._id});

    await mongoose.connection.close();
  });

  it('should return not found doctor', async () => {
    const resp = await server.put('/doctor/add-date').send({
      doctor_id: "5fc60ba7593bd4349c5ae0aa",
      dateTime: ["2020-12-9 16:25", "2020-12-9 16:20"]
    });

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('Doctor not found!');

  });

  it('should return Array error', async () => {
    const resp = await server.put('/doctor/add-date').send({
      doctor_id: doctor._id,
      dateTime: "Hello"
    });

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('Slots should be Array Date!');

  });

  it('should return error Date', async () => {
    const resp = await server.put('/doctor/add-date').send({
      doctor_id: doctor._id,
      dateTime: ["2020-12-3 10:00"]
    });

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('You entered a past date or wrong format date. Date format (yyyy-mm-dd hh:mm)');

  });

  it('should return error Date already exist', async () => {
    const resp = await server.put('/doctor/add-date').send({
      doctor_id: doctor._id,
      dateTime: [moment(doctor.slots[0]).format('YYYY-MM-DD HH:mm')]
    });

    expect(resp.status).toBe(400);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('Some date already exist!');

  });

  it('should add a date when the doctor still has a past slot', async () => {
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await DoctorModel.updateOne({_id: doctor._id}, {$push: {slots: past}});

    const resp = await server.put('/doctor/add-date').send({
      doctor_id: doctor._id,
      dateTime: [moment().add(5, 'hours').format('YYYY-MM-DD HH:mm')]
    });
    expect(resp.status).toBe(200);

    await clearPastSlots();
    const updated = await DoctorModel.findById(doctor._id);
    expect(updated!.slots.every(slot => slot > past)).toBe(true);
    expect(updated!.slots).toHaveLength(2);

  });

  it('should return successful message', async () => {
    const date = new Date();
    date.setSeconds(0);
    date.setMilliseconds(0);

    const resp = await server.put('/doctor/add-date').send({
      doctor_id: doctor._id,
      dateTime: [moment(date.setHours(date.getHours() + 2)).format('YYYY-MM-DD HH:mm')]
    });

    expect(resp.status).toBe(200);
    expect(typeof resp.body).toBe('object');
    expect(resp.body).toHaveProperty('message');
    expect(resp.body.message).toBe('Date has been added!');

  });
});
