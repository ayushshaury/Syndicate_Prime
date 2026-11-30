import { Team, Player, TeamMember } from '../models/Team.js';
import { Registration } from '../models/Registration.js';
import { normalizeTeamName, slugify } from '../utils/slugify.js';

export async function processTeamRegistration({ event, user, payload }) {
  const { teamName, teamTag, region, logoUrl, players, answers } = payload;

  const expectedMin = event.squadSize || 4;
  const expectedMax = expectedMin + (event.subsAllowed || 0);
  if (!Array.isArray(players) || players.length < expectedMin || players.length > expectedMax) {
    const err = new Error(
      `Squad size must be between ${expectedMin} and ${expectedMax} players for this event.`
    );
    err.status = 400;
    throw err;
  }

  const normalizedName = normalizeTeamName(teamName);
  const cleanTag = teamTag.trim().toUpperCase();
  const conflictFlags = [];

  // Check duplicate UID within same submission
  const uids = players.map((p) => String(p.ffUid).trim());
  if (new Set(uids).size !== uids.length) {
    const err = new Error('Duplicate Free Fire UID found within your squad submission.');
    err.status = 400;
    throw err;
  }

  // Detect or create Team
  let team = await Team.findOne({ normalizedName });
  if (!team) {
    let baseSlug = slugify(teamName) || `team-${Date.now()}`;
    const existingSlug = await Team.findOne({ slug: baseSlug });
    if (existingSlug) {
      baseSlug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
    }
    team = await Team.create({
      name: teamName.trim(),
      normalizedName,
      tag: cleanTag,
      slug: baseSlug,
      logoUrl: logoUrl || '',
      region: region || 'India',
      captainUserId: user._id,
    });
  } else {
    conflictFlags.push('EXISTING_TEAM_NAME_MATCH');
  }

  // Check if team already registered for this event
  const existingReg = await Registration.findOne({ eventId: event._id, teamId: team._id });
  if (existingReg) {
    const err = new Error('This team is already registered for this event.');
    err.status = 409;
    throw err;
  }

  // Detect or create Players & link TeamMembers
  for (let i = 0; i < players.length; i += 1) {
    const p = players[i];
    const ffUid = String(p.ffUid).trim();
    let player = await Player.findOne({ ffUid });
    if (!player) {
      player = await Player.create({
        ffUid,
        ign: p.ign.trim(),
        realName: p.realName?.trim() || '',
        role: p.role || 'Flex',
      });
    } else if (player.ign !== p.ign.trim()) {
      player.ign = p.ign.trim();
      await player.save();
    }

    await TeamMember.findOneAndUpdate(
      { teamId: team._id, playerId: player._id },
      {
        teamId: team._id,
        playerId: player._id,
        role: p.role || 'Flex',
        isSub: Boolean(p.isSub || i >= expectedMin),
      },
      { upsert: true, new: true }
    );
  }

  const approvedCount = await Registration.countDocuments({
    eventId: event._id,
    status: 'approved',
  });

  let status = 'pending';
  if (approvedCount >= event.slots) {
    status = 'waitlist';
  } else if (event.autoApprove && conflictFlags.length === 0) {
    status = 'approved';
  }

  const registration = await Registration.create({
    eventId: event._id,
    teamId: team._id,
    userId: user._id,
    status,
    answers: answers || {},
    conflictFlags,
    slotNo: status === 'approved' ? approvedCount + 1 : null,
  });

  return { registration, team, conflictFlags };
}
