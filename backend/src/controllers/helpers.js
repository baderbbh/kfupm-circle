import { toPublicUser, toItem } from '../utils/serializers.js';

// Fills in user references (e.g. userId, senderId) with the user's name and
// role, so the front end can show who a membership or message belongs to.
export async function populateUsers(docs, paths) {
  await Promise.all(
    docs.flatMap((doc) => paths.map((path) => doc.populate({ path, select: 'name role' }))),
  );
  return docs;
}

// A populated user reference as a public user, or null if the user was deleted.
// Works for both populated documents and plain ids.
export function userRef(value) {
  if (!value || !value.name) {
    return null;
  }
  return toPublicUser(value);
}

export function sameId(a, b) {
  return a?.toString() === b?.toString();
}

// An invitation with the sender's name (populate senderId first)
export function toInvitation(invitation) {
  const { senderId, receiverId, ...rest } = toItem(invitation);
  return {
    ...rest,
    sender: userRef(invitation.senderId),
    receiverId: (invitation.receiverId?._id ?? invitation.receiverId).toString(),
  };
}
