import { Request, Response } from "express";
import { supabase } from "../config/supabase";
import transporter from "@/config/email";
import * as crypto from "crypto";
import { Team } from "@/models/Team";

type TeamMember = {
  user_id: string;
  name: string;
  email: string;
  role: string;
};

type Team = {
  id: string;
  name: string;
  members: TeamMember[];
};
class TeamController {
  async createTeam(req: Request, res: Response) {
    try {
      const { name } = req.body;
      const userId = req.user?.id;

      // Validate input
      if (!name || typeof name !== "string") {
        return res.status(400).json({ error: "Team name is required." });
      }

      if (!userId) {
        return res.status(401).json({ error: "User not authenticated." });
      }

      const now = new Date().toISOString();

      // 1. Insert into teams
      const { data: teamData, error: teamError } = await supabase
        .from("teams")
        .insert([{ name, created_at: now, created_by: userId }])
        .select()
        .single();

      if (teamError || !teamData) {
        throw teamError ?? new Error("Failed to create team");
      }

      // 2. Add creator as team owner
      const { error: memberError } = await supabase
        .from("team_members")
        .insert([
          {
            team_id: teamData.id,
            user_id: userId,
            role: "owner",
            added_at: now,
            added_by: userId,
          },
        ]);

      if (memberError) {
        throw memberError;
      }

      return res.status(201).json({
        message: "Team created successfully.",
        team: teamData,
      });
    } catch (error: any) {
      console.error("Error creating team:", error);
      return res.status(500).json({
        error: "Error creating team",
        details: error.message || "Unknown error occurred",
      });
    }
  }
  async getTeams(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated." });
      }

      // Step 1: Get all team IDs where user is a member
      const { data: memberships, error: membershipError } = await supabase
        .from("team_members")
        .select("team_id")
        .eq("user_id", userId);

      if (membershipError || !memberships) {
        throw membershipError ?? new Error("Failed to fetch memberships");
      }

      const teamIds = memberships.map((m) => m.team_id);

      if (teamIds.length === 0) {
        return res.status(200).json({ teams: [] });
      }

      // Step 2: Get all teams the user is a member of
      const { data: teams, error: teamError } = await supabase
        .from("teams")
        .select("*")
        .in("id", teamIds);

      const { data: pendingInvitations, error: teamPeningError } =
        await supabase
          .from("team_invitations")
          .select("*")
          .in("team_id", teamIds);
      if (teamError || !teams) {
        throw teamError ?? new Error("Failed to fetch teams");
      }

      // Step 3: Get all members of these teams
      const { data: allMembers, error: membersError } = await supabase
        .from("team_members")
        .select("user_id, role, team_id")
        .in("team_id", teamIds);

      if (membersError || !allMembers) {
        throw membersError ?? new Error("Failed to fetch team members");
      }

      // Step 4: Get all users for these members
      const userIds = Array.from(new Set(allMembers.map((m) => m.user_id)));

      const { data: users, error: usersError } = await supabase
        .from("users")
        .select("id, name, email")
        .in("id", userIds);

      if (usersError || !users) {
        throw usersError ?? new Error("Failed to fetch users");
      }

      // Create a user lookup map for fast access
      const userMap = new Map(users.map((u) => [u.id, u]));

      // Group members by team_id
      const membersByTeam = allMembers.reduce((acc, member) => {
        if (!acc[member.team_id]) acc[member.team_id] = [];
        acc[member.team_id].push({
          user_id: member.user_id,
          role: member.role,
          name: userMap.get(member.user_id)?.name ?? null,
          email: userMap.get(member.user_id)?.email ?? null,
          team_id: member.team_id,
        });
        return acc;
      }, {} as Record<string | number, Array<any>>);

      // Attach members to each team
      const teamDetails = [
        ...teams.map((team) => ({
          ...team,
          members: membersByTeam[team.id] ?? [],
        })),
        // pendingInvitations
      ];

      return res.status(200).json({
        message: "Teams fetched successfully.",
        teams: teamDetails,
        pendingInvitations: pendingInvitations ?? [],
      });
    } catch (error: any) {
      console.error("Error fetching teams:", error);
      return res.status(500).json({
        error: "Error fetching teams",
        details: error.message || "Unknown error occurred",
      });
    }
  }
  // Here you can integrate with DB and email service
  async inviteMember(req: Request, res: Response) {
    const { teamId } = req.params;
    const { email, role } = req.body;
    const invitedBy = req.user?.id; // assuming you have auth middleware

    if (!email || !role || !invitedBy) {
      return res.status(400).json({
        message: "Missing required fields: email, role, or invited_by",
      });
    }
    const invitedAt = new Date();
    const expiresAt = new Date(invitedAt.getTime() + 7 * 24 * 60 * 60 * 1000); // expires in 7 days
    //call inviteMemberToTeam function
    try {
      await Team.inviteMemberToTeam(teamId, email, role);
    } catch (error) {
      console.error("Error inviting member:", error);
      return res.status(500).json({
        message: "Failed to invite member",
        error: error,
      });
    }
    const { data, error } = await supabase.from("team_invitations").insert([
      {
        team_id: teamId,
        email,
        role,
        invited_at: invitedAt.toISOString(),
        invited_by: invitedBy,
        expires_at: expiresAt.toISOString(),
      },
    ]);

    if (error) {
      console.error("Supabase insert error:", error);
      return res
        .status(500)
        .json({ message: "Failed to create invitation", error: error.message });
    }

    return res.status(200).json({
      message: "Invitation sent successfully",
      data,
    });
  }
  async acceptInvite(req: Request, res: Response) {
    const { teamId } = req.params;
    const { email, role } = req.body;
    const invitedBy = req.user?.id; // assuming you have auth middleware

    if (!email || !role || !invitedBy) {
      return res.status(400).json({
        message: "Missing required fields: email, role, or invited_by",
      });
    }

    try {
      await Team.acceptInvite(teamId, email);
    } catch (error) {
      console.error("Error accepting invite:", error);
      return res.status(500).json({
        message: "Failed to accept invitation",
        error: error,
      });
    }

    return res.status(200).json({
      message: "Invitation accepted successfully",
    });
  }
}

export default new TeamController();
