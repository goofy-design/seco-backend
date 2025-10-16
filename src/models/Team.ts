import transporter from "@/config/email";
import { supabase } from "@/config/supabase";
import * as crypto from "crypto";
type CreateTeamInput = {
  name: string;
  userId: string;
};

type CreateTeamResponse = {
  teamId?: string;
  error?: string;
};

export const Team = {
  async createTeam({
    name,
    userId,
  }: CreateTeamInput): Promise<CreateTeamResponse> {
    const now = new Date().toISOString();

    // 1. Create the team
    const { data: teamData, error: teamError } = await supabase
      .from("teams")
      .insert([{ name, created_at: now }])
      .select()
      .single();

    if (teamError || !teamData) {
      return { error: teamError?.message ?? "Failed to create team" };
    }

    // 2. Add creator as team owner
    const { error: memberError } = await supabase.from("team_members").insert([
      {
        team_id: teamData.id,
        user_id: userId,
        role: "owner",
        added_at: now,
      },
    ]);

    if (memberError) {
      return { error: memberError.message };
    }

    return { teamId: teamData.id };
  },
  async inviteMemberToTeam(teamId: string, email: string, role: string) {
    // TODO Check if team exists
    // TODO Check if email already exists in team
    // 3. Create invitation entry in DB (or send email directly)
    // 4. Return success
    try {
      const joinToken = crypto.randomBytes(20).toString("hex");

      // Create join URL
      const joinUrl = `https://api.getseco.com/api/teams/join/${teamId}/${joinToken}`;
      // Send email
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Team Invitation",
        html: `Hello,\n\n
        You are receiving this because you have been invited to join a team.\n\n
        Please click on the following link, or paste this into your browser to complete the process:\n\n
        ${joinUrl}\n\n
        If you did not request this, please ignore this email.\n`,
      };
      await transporter.sendMail(mailOptions);
    } catch (error) {
      console.error("Error sending email:", error);
      throw new Error("Failed to send invitation email.");
    }

    return {
      teamId,
      email,
      role,
      invitedAt: new Date(),
    };
  },
  async acceptInvite(teamId: string, userId: string) {
    // TODO Check if team exists
    // TODO Check if user is already a member of the team
    // 5. Add user to team members table
    const now = new Date().toISOString();
    const { error: memberError } = await supabase.from("team_members").insert([
      {
        team_id: teamId,
        user_id: userId,
        role: "member",
        added_at: now,
      },
    ]);

    if (memberError) {
      return { error: memberError.message };
    }

    return {
      message: "Invitation accepted successfully.",
      teamId,
      userId,
    };
  },
};
