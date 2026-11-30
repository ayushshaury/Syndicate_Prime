import bcrypt from 'bcryptjs';
import { connectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Team, Player, TeamMember } from '../models/Team.js';
import { Registration } from '../models/Registration.js';
import { Match, MatchResult } from '../models/Match.js';
import { Poll, PollOption } from '../models/Poll.js';
import { calculateMatchScore, recomputeEventLeaderboard } from '../services/scoringService.js';

async function seed() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('[seed] Please set MONGODB_URI in backend/.env before running seed.');
    process.exit(1);
  }

  // 1. Seed Admin User
  const adminEmail = env.adminSeedEmail.toLowerCase();
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(env.adminSeedPassword, 12);
    admin = await User.create({
      email: adminEmail,
      passwordHash,
      role: 'admin',
      displayName: 'Syndicate Admin',
      verifiedAt: new Date(),
    });
    console.log(`[seed] Created admin user: ${adminEmail}`);
  }

  // 2. Seed Events
  const eventsData = [
    {
      slug: 'syndicate-prime-showdown-s1',
      title: 'Syndicate Prime Showdown — Season 1',
      subtitle: '48 Squads · Free to Enter · Bermuda / Purgatory / Kalahari',
      status: 'registration_open',
      mode: 'squad',
      squadSize: 4,
      subsAllowed: 2,
      slots: 48,
      startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      prizePool: '₹50,000 Prize Pool · Free Entry',
      maps: ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine'],
      bannerUrl: '/images/event-banner-1.jpg',
      featured: true,
      rules:
        '1. All players must use their registered Free Fire UID.\n2. Emulators and third-party scripts are strictly prohibited.\n3. Check-in opens 30 minutes before lobby start.',
    },
    {
      slug: 'crimson-clash-invitational',
      title: 'Crimson Clash Invitational',
      subtitle: '12 Invited & Qualified Squads · Live Finals',
      status: 'live',
      mode: 'squad',
      squadSize: 4,
      subsAllowed: 1,
      slots: 12,
      startsAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      prizePool: '₹1,00,000 Prize Pool · Free Entry',
      maps: ['Bermuda', 'Purgatory', 'Kalahari'],
      bannerUrl: '/images/event-banner-1.jpg',
      featured: true,
      rules: 'Standard Syndicate Prime competitive ruleset applies.',
    },
  ];

  const createdEvents = [];
  for (const ev of eventsData) {
    let doc = await Event.findOne({ slug: ev.slug });
    if (!doc) {
      doc = await Event.create(ev);
    }
    createdEvents.push(doc);
  }

  // 3. Seed Sample Teams & Leaderboard for the Live Event
  const liveEvent = createdEvents[1];
  const sampleTeams = [
    { name: 'Crimson Vipers', tag: 'CVP', region: 'India', kills: [11, 8], placements: [1, 3] },
    { name: 'Apex Reapers', tag: 'APR', region: 'India', kills: [9, 10], placements: [2, 1] },
    { name: 'Obsidian Nine', tag: 'OB9', region: 'India', kills: [7, 6], placements: [4, 2] },
    { name: 'Redline Syndicate', tag: 'RLS', region: 'India', kills: [8, 5], placements: [3, 5] },
    { name: 'PhantomProtocol', tag: 'PHP', region: 'India', kills: [5, 7], placements: [5, 4] },
  ];

  const teamDocs = [];
  for (let i = 0; i < sampleTeams.length; i += 1) {
    const t = sampleTeams[i];
    const slug = t.name.toLowerCase().replace(/\s+/g, '-');
    let team = await Team.findOne({ slug });
    if (!team) {
      team = await Team.create({
        name: t.name,
        normalizedName: t.name.toLowerCase(),
        tag: t.tag,
        slug,
        region: t.region,
        captainUserId: admin._id,
      });

      const player = await Player.create({
        ffUid: `${100000000 + i}`,
        ign: `${t.tag}_Captain`,
        role: 'IGL',
      });
      await TeamMember.create({ teamId: team._id, playerId: player._id, role: 'IGL', isSub: false });
    }
    teamDocs.push({ team, ...t });

    await Registration.findOneAndUpdate(
      { eventId: liveEvent._id, teamId: team._id },
      { eventId: liveEvent._id, teamId: team._id, userId: admin._id, status: 'approved', slotNo: i + 1 },
      { upsert: true }
    );
  }

  // 4. Seed 2 Published Matches for Live Event
  for (let m = 1; m <= 2; m += 1) {
    let match = await Match.findOne({ eventId: liveEvent._id, day: 1, matchNo: m });
    if (!match) {
      match = await Match.create({
        eventId: liveEvent._id,
        stage: 'Finals',
        day: 1,
        matchNo: m,
        map: m === 1 ? 'Bermuda' : 'Purgatory',
        status: 'published',
        publishedAt: new Date(),
      });
    }
    for (const item of teamDocs) {
      const placement = item.placements[m - 1];
      const kills = item.kills[m - 1];
      const scores = calculateMatchScore(placement, kills, liveEvent.scoringConfig);
      await MatchResult.findOneAndUpdate(
        { matchId: match._id, teamId: item.team._id },
        {
          matchId: match._id,
          teamId: item.team._id,
          placement,
          kills,
          placementPoints: scores.placementPoints,
          killPoints: scores.killPoints,
          points: scores.totalPoints,
        },
        { upsert: true }
      );
    }
  }
  await recomputeEventLeaderboard(liveEvent._id, 'overall');

  // 5. Seed Sample Poll
  const existingPoll = await Poll.findOne({ pinned: true });
  if (!existingPoll) {
    const poll = await Poll.create({
      eventId: liveEvent._id,
      type: 'prediction',
      question: 'Who takes the Crimson Clash Invitational Finals?',
      endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      resultVisibility: 'live',
      pinned: true,
    });
    await PollOption.insertMany([
      { pollId: poll._id, label: 'Crimson Vipers (CVP)', votesCount: 42 },
      { pollId: poll._id, label: 'Apex Reapers (APR)', votesCount: 38 },
      { pollId: poll._id, label: 'Obsidian Nine (OB9)', votesCount: 27 },
      { pollId: poll._id, label: 'Redline Syndicate (RLS)', votesCount: 19 },
    ]);
  }

  console.log('[seed] Completed successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
