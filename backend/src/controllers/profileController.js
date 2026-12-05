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

// PUT /api/profile
// Creates the profile the first time (201, major required), then updates it
// (200, only the fields that are sent change).
export async function saveMyProfile(req, res) {
  const data = req.validated.body;
  const existing = await getProfile(req.user._id);

  if (!existing) {
    if (!data.major) {
      throw ApiError.validation({ major: 'major is required' });
    }
    const profile = await createProfile(req.user._id, data);
    return sendCreated(res, { message: 'Profile created successfully', data: toProfile(profile) });
  }

  const profile = await updateProfile(req.user._id, data);
  return sendSuccess(res, { message: 'Profile updated successfully', data: toProfile(profile) });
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

  sendSuccess(res, { data: students.map(toStudent) });
}

// GET /api/students/recommendations
export async function listRecommendations(req, res) {
  const students = await getRecommendations(req.user._id);
  sendSuccess(res, { data: students.map(toStudent) });
}

// GET /api/students/:id
export async function getStudent(req, res) {
  const student = await getStudentById(req.validated.params.id);
  if (!student) {
    throw ApiError.notFound('Student not found');
  }
  sendSuccess(res, { data: toStudent(student) });
}
