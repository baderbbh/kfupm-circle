import ApiError from '../utils/ApiError.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { toProfile, toStudent } from '../utils/serializers.js';
import {
  getProfile,
  createProfile,
  updateProfile,
  getStudentById,
  searchStudents,
  getRecommendations,
} from '../services/profileService.js';

// GET /api/profile
export async function getMyProfile(req, res) {
  const profile = await getProfile(req.user._id);
  if (!profile) {
    throw ApiError.notFound('You have not set up your profile yet');
  }
  sendSuccess(res, { data: toProfile(profile) });
}

// POST /api/profile
export async function createMyProfile(req, res) {
  if (await getProfile(req.user._id)) {
    throw ApiError.conflict('Your profile already exists. Use PATCH /api/profile to edit it');
  }
  const profile = await createProfile(req.user._id, req.validated.body);
  sendCreated(res, { message: 'Profile created', data: toProfile(profile) });
}

// PATCH /api/profile
export async function updateMyProfile(req, res) {
  if (!(await getProfile(req.user._id))) {
    throw ApiError.notFound('You have not set up your profile yet');
  }
  const profile = await updateProfile(req.user._id, req.validated.body);
  sendSuccess(res, { message: 'Profile saved', data: toProfile(profile) });
}

// GET /api/students?major=&course=&interest=&search=
export async function listStudents(req, res) {
  const { major, course, interest, search } = req.validated.query;
  const myId = req.user._id.toString();

  let students = await searchStudents({ major, course, interest });
  students = students.filter((student) => student.user._id.toString() !== myId);

  if (search) {
    const term = search.toLowerCase();
    students = students.filter((student) => student.user.name.toLowerCase().includes(term));
  }

  sendSuccess(res, { data: students.map(toStudent), meta: { total: students.length } });
}

// GET /api/students/recommendations
export async function listRecommendations(req, res) {
  const students = await getRecommendations(req.user._id);
  sendSuccess(res, { data: students.map(toStudent), meta: { total: students.length } });
}

// GET /api/students/:id
export async function getStudent(req, res) {
  const student = await getStudentById(req.validated.params.id);
  if (!student) {
    throw ApiError.notFound('Student not found');
  }
  sendSuccess(res, { data: toStudent(student) });
}
