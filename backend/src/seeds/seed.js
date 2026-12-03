import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import Category from '../models/Category.js';
import Club from '../models/Club.js';
import Membership from '../models/Membership.js';
import Announcement from '../models/Announcement.js';
import Activity from '../models/Activity.js';
import EventInterest from '../models/EventInterest.js';
import Connection from '../models/Connection.js';
import Message from '../models/Message.js';
import Invitation from '../models/Invitation.js';
import Report from '../models/Report.js';

import {
  students,
  clubs,
  activities,
  startingConnections,
  startingConversations,
  startingInvitations
} from '../../../frontend/src/data/studentData.js';

import {
  majors,
  availableCourses,
  suggestedInterests
} from '../../../frontend/src/data/profileOptions.js';

// add a document only if it doesnt exist
async function add(Model, filter, data) {
  return await Model.findOneAndUpdate(filter, {
    $setOnInsert: data
  }, {
    upsert: true,
    returnDocument: 'after',
    runValidators: true,
    setDefaultsOnInsert: true,
    timestamps: false
  }).exec();
}

// sample accounts are not for login
async function addUser(name, email, role = 'student') {
  return await add(User, { email }, {
    name,
    email,
    role,
    passwordHash: 'disabled-demo-account',
    isVerified: false,
    accountStatus: 'suspended',
    createdAt: new Date(),
    updatedAt: new Date()
  });
}

// use Saudi time for activity dates
function activityDate(activity) {
  return new Date(`${activity.day} ${activity.month} ${activity.year} ${activity.time} GMT+0300`);
}

async function seed() {
  await connectDB();

  try {
    // wait for unique indexes
    await Promise.all([
      User,
      Profile,
      Category,
      Club,
      Membership,
      Announcement,
      Activity,
      EventInterest,
      Connection,
      Message,
      Invitation,
      Report
    ].map(Model => Model.init()));

    // sample categories
    const categories = [
      ...majors.map(name => ({ type: 'major', name })),
      ...availableCourses.map(name => ({ type: 'course', name })),
      ...[...suggestedInterests, 'Cybersecurity'].map(name => ({
        type: 'interest',
        name
      })),
      ...students.flatMap(student => [
        { type: 'major', name: student.major },
        ...student.courses.map(name => ({ type: 'course', name })),
        ...student.interests.map(name => ({ type: 'interest', name }))
      ])
    ];

    for (const category of categories) {
      await add(Category, category, category);
    }

    console.log('Categories added');

    // signed in student from App.jsx
    const demoStudent = {
      id: 'ahmed',
      name: 'Ahmed Al-Dossary',
      major: 'Software Engineering',
      bio: 'Software engineering student interested in game development, user experience, and meeting people for campus activities.',
      courses: ['SWE 363', 'SWE 387'],
      interests: ['Game development', 'UX research'],
      hobbies: ['Football', 'board games', 'hiking'],
      preferredActivities: 'Workshops, study sessions, hackathons',
      clubs: ['Coding Club'],
      interestedActivities: []
    };

    const allStudents = [...students, demoStudent];
    const users = {};

    // add students and profiles
    for (const student of allStudents) {
      const email = `${student.id}@example.com`;
      const user = await addUser(student.name, email);

      users[student.id] = user;

      await add(Profile, { userId: user._id }, {
        userId: user._id,
        major: student.major,
        courses: student.courses,
        interests: student.interests,
        hobbies: student.hobbies,
        preferredActivities: student.preferredActivities.split(', '),
        bio: student.bio,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    // add managers and admin
    const manager = await addUser(
      'Sara Mansour',
      'clubmanager@kfupm.edu.sa',
      'manager'
    );

    const uxManager = await addUser(
      'Huda Al-Harbi',
      'huda-manager@example.com',
      'manager'
    );

    await addUser(
      'Noor Al-Salem',
      'admin-demo@example.com',
      'admin'
    );

    console.log('Users and profiles added');

    // extra clubs referenced in the sample data
    const allClubs = [
      ...clubs,
      {
        id: 'coding',
        name: 'Coding Club',
        description: 'Sample coding club',
        interests: [],
        contact: 'coding@example.com',
        announcements: []
      },
      {
        id: 'photography',
        name: 'Photography Community',
        description: 'Sample photography community',
        interests: ['Photography'],
        contact: 'photography@example.com',
        announcements: []
      }
    ];

    const clubDocs = {};

    // add clubs and announcements
    for (const club of allClubs) {
      const owner = club.id === 'ux-product' ? uxManager : manager;

      const doc = await add(Club, { name: club.name }, {
        name: club.name,
        description: club.description,
        interests: club.interests,
        contactEmail: club.contact,
        managerId: owner._id,
        createdBy: owner._id,
        status: 'approved',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      clubDocs[club.id] = doc;

      for (const announcement of club.announcements) {
        const filter = {
          clubId: doc._id,
          title: announcement.title
        };

        await add(Announcement, filter, {
          ...filter,
          message: announcement.body,
          authorId: owner._id,
          createdAt: new Date(
            club.id === 'ux-product'
              ? '2025-05-10T00:00:00+03:00'
              : '2025-05-12T00:00:00+03:00'
          )
        });
      }
    }

    console.log('Clubs and announcements added');

    // link students to clubs
    for (const student of allStudents) {
      for (const name of student.clubs) {
        const club = allClubs.find(item => item.name === name);

        if (!club) continue;

        const filter = {
          userId: users[student.id]._id,
          clubId: clubDocs[club.id]._id
        };

        await add(Membership, filter, {
          ...filter,
          status: 'approved',
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }

    console.log('Memberships added');

    // add activities that belong to clubs
    const activityDocs = {};

    for (const activity of activities) {
      const club = allClubs.find(item => item.name === activity.host);

      if (!club) {
        console.log(`Skipped peer-led activity: ${activity.title}`);
        continue;
      }

      const filter = {
        clubId: clubDocs[club.id]._id,
        title: activity.title
      };

      activityDocs[activity.id] = await add(Activity, filter, {
        ...filter,
        description: activity.about,
        dateTime: activityDate(activity),
        location: activity.location,
        status: activity.cancelled ? 'cancelled' : 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    // add students interested in activities
    for (const student of allStudents) {
      for (const id of student.interestedActivities) {
        if (!activityDocs[id]) continue;

        const filter = {
          activityId: activityDocs[id]._id,
          userId: users[student.id]._id
        };

        await add(EventInterest, filter, {
          ...filter,
          createdAt: new Date()
        });
      }
    }

    console.log('Activities and event interests added');

    // sample connections with Ahmed
    const ahmed = users.ahmed;

    for (const [id, connection] of Object.entries(startingConnections)) {
      const other = users[id];
      const incoming = connection.status === 'incoming';

      const filter = {
        senderId: incoming ? other._id : ahmed._id,
        receiverId: incoming ? ahmed._id : other._id
      };

      // check both directions
      const existing = await Connection.findOne({
        $or: [
          filter,
          {
            senderId: filter.receiverId,
            receiverId: filter.senderId
          }
        ]
      }).exec();

      if (!existing) {
        await add(Connection, filter, {
          ...filter,
          status: connection.status === 'connected'
            ? 'accepted'
            : 'pending',
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }

    console.log('Connections added');

    // add sample messages
    for (const [id, conversation] of Object.entries(startingConversations)) {
      for (const message of conversation) {
        const fromMe = message.from === 'me';

        const filter = {
          senderId: fromMe ? ahmed._id : users[id]._id,
          receiverId: fromMe ? users[id]._id : ahmed._id,
          content: message.text
        };

        await add(Message, filter, {
          ...filter,
          createdAt: new Date(`20 May 2025 ${message.time} GMT+0300`)
        });
      }
    }

    console.log('Messages added');

    // add sample invitations
    for (const invitation of startingInvitations) {
      const club = clubDocs[invitation.clubId];

      const filter = {
        senderId: club.managerId,
        receiverId: ahmed._id,
        clubId: club._id,
        type: 'club',
        title: invitation.title
      };

      await add(Invitation, filter, {
        ...filter,
        status: invitation.status,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    console.log('Invitations added');

    // add sample report
    const report = {
      reporterId: ahmed._id,
      targetType: 'club',
      targetId: clubDocs.photography._id,
      reason: 'Outdated contact information'
    };

    await add(Report, report, {
      ...report,
      details: 'The club contact information may no longer be accurate.',
      status: 'pending',
      createdAt: new Date('2025-05-17T15:15:00+03:00'),
      updatedAt: new Date()
    });

    console.log('Sample report added');
    console.log('Seed complete');

  } finally {
    // close connection
    await mongoose.disconnect();
  }
}

await seed();