/**
 * Reset team registration method
 * 
 * reviewed: 10-5-2020
 * reviewer: wraith
 */

const Team = require('../../models/team-models');

/**
 * @name resetTeamRegistrations
 * @description resets all team registrations to empty for a new season of registering
 * @function
 */
async function resetTeamRegistrations() {

    const teams = await Team.find();
    for (const team of teams) {
        team.registration = {};
        team.markModified('registration');
        await team.save();
    }
    return { message: `Reset ${teams.length} teams` };
}

module.exports = resetTeamRegistrations;
