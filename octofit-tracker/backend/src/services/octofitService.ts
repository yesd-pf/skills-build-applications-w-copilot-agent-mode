import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || !mongoose.isValidObjectId(userId)
    || !mongoose.isValidObjectId(teamId)
  ) {
    throw Object.assign(new Error('Valid userId and teamId are required'), { status: 400 });
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    throw Object.assign(new Error('A valid activity type is required'), { status: 400 });
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw Object.assign(new Error('Minutes must be a positive number'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }
  if (!team) {
    throw Object.assign(new Error('Team not found'), { status: 404 });
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members = [] } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw Object.assign(new Error('A team name is required'), { status: 400 });
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw Object.assign(new Error('A team mascot is required'), { status: 400 });
  }
  if (!Array.isArray(members)) {
    throw Object.assign(new Error('Team members must be an array'), { status: 400 });
  }

  for (const memberId of members) {
    if (typeof memberId !== 'string' || !mongoose.isValidObjectId(memberId)) {
      throw Object.assign(new Error('Valid member IDs are required'), { status: 400 });
    }
  }

  const memberIds = [...new Set(
    (members as string[]).map((memberId) => new mongoose.Types.ObjectId(memberId).toHexString()),
  )];
  const existingMembers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
  if (existingMembers.length !== memberIds.length) {
    throw Object.assign(new Error('One or more team members do not exist'), { status: 404 });
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
  await Team.updateMany(
    { _id: { $ne: team._id }, members: { $in: memberIds } },
    { $pull: { members: { $in: memberIds } } },
  );
  await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    { $sort: { totalPoints: -1 } },
  ]);

  const teamIds = totals.map((entry) => entry._id);
  const teams = await Team.find({ _id: { $in: teamIds } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map((entry) => {
      const teamName = entry._id ? teamNames.get(entry._id.toString()) : undefined;
      return teamName
        ? { teamName, totalPoints: entry.totalPoints }
        : null;
    })
    .filter((entry): entry is { teamName: string; totalPoints: number } => entry !== null)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const normalizedEmail = userEmail.trim().toLowerCase();
  if (!normalizedEmail) {
    throw Object.assign(new Error('A user email is required'), { status: 400 });
  }

  const escapedEmail = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const user = await User.findOne({
    email: { $regex: `^${escapedEmail}$`, $options: 'i' },
  }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();

  const recentFocus = recentActivity?.type?.trim().toLowerCase();
  const goalFocus = typeof user.fitnessGoal === 'string' ? user.fitnessGoal.trim().toLowerCase() : '';

  let workout = recentFocus
    ? await Workout.findOne({ focus: recentFocus }).lean()
    : null;
  let reasonFocus = recentFocus;

  if (!workout && goalFocus) {
    workout = await Workout.findOne({ focus: goalFocus }).lean();
    reasonFocus = goalFocus;
  }

  if (!workout) {
    return [];
  }

  return [{
    ...workout,
    reason: `Recommended for ${reasonFocus} activity and fitness goal`,
  }];
}

export { User };
