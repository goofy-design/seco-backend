import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { supabase } from "@/config/supabase";

dotenv.config();

export interface EmailOptions {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  cc?: string | string[];
  bcc?: string | string[];
}

class MailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || ""),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass:
          process.env.SMTP_PASS,
      },
    });

    // Verify connection configuration
    this.verifyConnection();
  }

  private async verifyConnection(): Promise<void> {
    try {
      await this.transporter.verify();
    } catch (error) {
      console.error("SMTP connection verification failed:", error);
    }
  }

  async sendMail(options: EmailOptions): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.SMTP_FROM,
        to: Array.isArray(options.to) ? options.to.join(", ") : options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
        cc: Array.isArray(options.cc) ? options.cc.join(", ") : options.cc,
        bcc: Array.isArray(options.bcc) ? options.bcc.join(", ") : options.bcc,
      };

      const result = await this.transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      console.error("Error sending email:", error);
      throw new Error(`Failed to send email: ${error}`);
    }
  }

  async sendWelcomeEmail(to: string, name: string): Promise<boolean> {
    const html = `
      <h1>Welcome to SECO!</h1>
      <p>Hello ${name},</p>
      <p>Thank you for joining SECO. We're excited to have you on board!</p>
      <p>Best regards,<br>The SECO Team</p>
    `;

    return this.sendMail({
      to,
      subject: "Welcome to SECO",
      html,
      text: `Hello ${name}, Welcome to SECO! Thank you for joining us.`,
    });
  }

  async sendPasswordResetEmail(
    to: string,
    resetToken: string
  ): Promise<boolean> {
    const resetUrl = `${process.env.VITE_FRONTEND_BASE_URL}/reset-password?token=${resetToken}`;
    const html = `
      <h1>Password Reset Request</h1>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetUrl}">Reset Password</a>
      <p>If you didn't request this, please ignore this email.</p>
      <p>This link will expire in 1 hour.</p>
      <p>Best regards,<br>The SECO Team</p>
    `;

    return this.sendMail({
      to,
      subject: "Password Reset Request",
      html,
      text: `Password reset requested. Use this link: ${resetUrl}`,
    });
  }

  async sendNotificationEmail(
    to: string,
    title: string,
    message: string
  ): Promise<boolean> {
    const html = `
      <h1>${title}</h1>
      <p>${message}</p>
      <p>Best regards,<br>The SECO Team</p>
    `;

    return this.sendMail({
      to,
      subject: title,
      html,
      text: message,
    });
  }

  async testCustomSMTPConnection(smtpConfig: {
    smtpHost: string;
    smtpPort: string;
    smtpUsername: string;
    smtpPassword: string;
  }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const testTransporter = nodemailer.createTransport({
        host: smtpConfig.smtpHost,
        port: parseInt(smtpConfig.smtpPort),
        secure: false, // true for 465, false for other ports
        auth: {
          user: smtpConfig.smtpUsername,
          pass: smtpConfig.smtpPassword,
        },
      });
      console.log("Testing custom SMTP connection...");

      await testTransporter.verify();
      return { success: true };
    } catch (error: any) {
      console.error("Custom SMTP connection test failed:", error);
      return { success: false, error: error.message };
    }
  }

  async getConnectionStatus(): Promise<{
    success: boolean;
    message?: string;
  }> {
    try {
      await this.transporter.verify();
      return { success: true, message: "SMTP connection is active." };
    } catch (error) {
      console.error("SMTP connection error:", error);
      return { success: false, message: "Failed to connect to SMTP server." };
    }
  }

  async reinitialize(): Promise<void> {
    try {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || ""),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } catch (error) {
      console.error("Error reinitializing SMTP transporter:", error);
    }
  }

  // Helper function to get user data by ID
  private async getUserById(
    userId: string
  ): Promise<{ name: string; email: string; firstName?: string } | null> {
    try {
      const { data: user, error } = await supabase
        .from("users")
        .select("name, email")
        .eq("id", userId)
        .single();

      if (error || !user) {
        console.error("Error fetching user:", error);
        return null;
      }

      return {
        name: user.name,
        email: user.email,
        firstName: user.name?.split(" ")[0] || user.name,
      };
    } catch (error) {
      console.error("Error fetching user by ID:", error);
      return null;
    }
  }

  // Helper function to get judge data by ID
  private async getJudgeById(
    judgeId: string
  ): Promise<{ name: string; email: string; firstName?: string } | null> {
    try {
      const { data: judge, error } = await supabase
        .from("judge")
        .select("name, email")
        .eq("id", judgeId)
        .single();

      if (error || !judge) {
        console.error("Error fetching judge:", error);
        return null;
      }

      return {
        name: judge.name,
        email: judge.email,
        firstName: judge.name?.split(" ")[0] || judge.name,
      };
    } catch (error) {
      console.error("Error fetching judge by ID:", error);
      return null;
    }
  }

  // Helper function to get event data by ID
  private async getEventById(eventId: string): Promise<any | null> {
    try {
      const { data: event, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .single();

      if (error || !event) {
        console.error("Error fetching event:", error);
        return null;
      }

      return event;
    } catch (error) {
      console.error("Error fetching event by ID:", error);
      return null;
    }
  }

  // Internal functions that can be called by other files using IDs

  // 1. Send Application Submitted Email by User ID
  async sendApplicationSubmittedEmailById(
    userId: string,
    eventId: string
  ): Promise<boolean> {
    const user = await this.getUserById(userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    const event = await this.getEventById(eventId);
    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    const { data: adminMailSettings, error: adminMailError } = await supabase
      .from("notification_setting")
      .select("new_applications")
      .single();

    if (adminMailError) {
      console.error("Error fetching admin mail settings:", adminMailError);
      return false;
    }

    if (adminMailSettings?.new_applications === false) {
      console.log("Admin has disabled new application notification emails.");
      return false;
    }

    const programName = event.title || "the program you applied for";
    const subject = "Your application has been submitted successfully";
    const html = `
      <p>Hi ${user.firstName},</p>
      <p>Thank you for applying to ${programName}. Your application has been received and is now under review. We'll notify you once there are updates.</p>
      <p>— Team Seco</p>
    `;
    const text = `Hi ${user.firstName},\n\nThank you for applying to ${programName}. Your application has been received and is now under review. We'll notify you once there are updates.\n\n— Team Seco`;

    return this.sendMail({ to: user.email, subject, html, text });
  }

  // 2. Send Registration Confirmed Email by User ID and Event ID
  async sendRegistrationConfirmedEmailById(
    userId: string,
    eventId: string
  ): Promise<boolean> {
    const user = await this.getUserById(userId);
    const event = await this.getEventById(eventId);

    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    const subject = `You're registered for ${event.title} 🎉`;
    const eventDate = event.event_date
      ? new Date(event.event_date).toLocaleDateString()
      : "";
    const eventTime = event.event_time || "";
    const venue = event.venue || event.meeting_link || "";

    const html = `
      <p>Hi ${user.firstName},</p>
      <p>Your registration for ${
        event.title
      } is confirmed. We look forward to having you with us${
      eventDate ? ` on ${eventDate}` : ""
    }${eventTime ? ` at ${eventTime}` : ""}${venue ? ` at ${venue}` : ""}.</p>
      <p>Save the date and see you soon!</p>
      <p>— Team Seco</p>
    `;
    const text = `Hi ${user.firstName},\n\nYour registration for ${
      event.title
    } is confirmed. We look forward to having you with us${
      eventDate ? ` on ${eventDate}` : ""
    }${eventTime ? ` at ${eventTime}` : ""}${
      venue ? ` at ${venue}` : ""
    }.\n\nSave the date and see you soon!\n\n— Team Seco`;

    return this.sendMail({ to: user.email, subject, html, text });
  }

  // 3. Send Event Details Updated Email by User ID and Event ID
  async sendEventDetailsUpdatedEmailById(eventId: string): Promise<boolean> {
    const { data: users, error: usersError } = await supabase
      .from("event_applications")
      .select("user_id")
      .eq("event_id", eventId);

    // Get unique user IDs
    const uniqueUsers = users
      ? Array.from(new Set(users.map((u) => u.user_id))).map((user_id) => ({
          user_id,
        }))
      : [];
    const event = await this.getEventById(eventId);

    if (usersError) {
      console.error("Error fetching users:", usersError);
      return false;
    }
    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }
    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    const { start_date: newDate, location_name: newVenue } = event;
    const responses = [];
    for (const userData of uniqueUsers || []) {
      const user = await this.getUserById(userData.user_id);
      const { data: mailData, error: mailError } = await supabase
        .from("account")
        .select("email_notification")
        .eq("user_id", userData.user_id)
        .single();

      if (mailData?.email_notification === false) {
        continue;
      }
      const subject = `Update: ${event.title} schedule change`;
      const html = `
      <p>Hi ${user?.firstName},</p>
      <p>Please note that the details for ${event.title} have been updated:</p>
      <ul>
        ${newDate ? `<li><strong>Date:</strong> ${newDate}</li>` : ""}
        ${newVenue ? `<li><strong>Venue/Link:</strong> ${newVenue}</li>` : ""}
      </ul>
      <p>Thanks for staying flexible, and we can't wait to see you there.</p>
      <p>— Team Seco</p>
    `;
      const text = `Hi ${
        user?.firstName
      },\n\nPlease note that the details for ${
        event.title
      } have been updated:\n\n${newDate ? `Date: ${newDate}\n` : ""}${
        newVenue ? `Venue/Link: ${newVenue}\n` : ""
      }\nThanks for staying flexible, and we can't wait to see you there.\n\n— Team Seco`;

      responses.push(
        this.sendMail({ to: user?.email || "", subject, html, text })
      );
    }
    console.log("Email responses:", responses);
    const results = await Promise.all(responses);
    return results.every((result) => result === true);
  }

  // 4. Send Event Reminder Email by User ID and Event ID
  async sendEventReminderEmailById(
    userId: string,
    eventId: string
  ): Promise<boolean> {
    const user = await this.getUserById(userId);
    const event = await this.getEventById(eventId);

    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    const eventDate = event.event_date
      ? new Date(event.event_date).toLocaleDateString()
      : "";
    const eventTime = event.event_time || "";
    const venue = event.venue || event.meeting_link || "";

    const subject = `Reminder: ${event.title} is happening tomorrow`;
    const html = `
      <p>Hi ${user.firstName},</p>
      <p>Just a quick reminder: ${event.title} is happening${
      eventDate && eventTime
        ? ` on ${eventDate} at ${eventTime}`
        : eventDate
        ? ` on ${eventDate}`
        : eventTime
        ? ` at ${eventTime}`
        : ""
    }${venue ? ` at ${venue}` : ""}.</p>
      <p>We're excited to have you with us!</p>
      <p>— Team Seco</p>
    `;
    const text = `Hi ${user.firstName},\n\nJust a quick reminder: ${
      event.title
    } is happening${
      eventDate && eventTime
        ? ` on ${eventDate} at ${eventTime}`
        : eventDate
        ? ` on ${eventDate}`
        : eventTime
        ? ` at ${eventTime}`
        : ""
    }${
      venue ? ` at ${venue}` : ""
    }.\n\nWe're excited to have you with us!\n\n— Team Seco`;

    return this.sendMail({ to: user.email, subject, html, text });
  }

  // 5. Send RSVP Reminder Email by User ID and Event ID
  async sendRSVPReminderEmailById(
    userId: string,
    eventId: string,
    rsvpLink?: string
  ): Promise<boolean> {
    const user = await this.getUserById(userId);
    const event = await this.getEventById(eventId);

    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    const subject = `Don't forget to RSVP for ${event.title}`;
    const rsvpButton = rsvpLink
      ? `<a href="${rsvpLink}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Confirm RSVP</a>`
      : "";

    const html = `
      <p>Hi ${user.firstName},</p>
      <p>We noticed you haven't confirmed your RSVP for ${
        event.title
      } yet. Please take a moment to confirm your attendance so we can plan accordingly.</p>
      ${rsvpButton ? `<p>👉 ${rsvpButton}</p>` : ""}
      <p>— Team Seco</p>
    `;
    const text = `Hi ${
      user.firstName
    },\n\nWe noticed you haven't confirmed your RSVP for ${
      event.title
    } yet. Please take a moment to confirm your attendance so we can plan accordingly.\n\n${
      rsvpLink ? `👉 Confirm RSVP: ${rsvpLink}\n` : ""
    }\n— Team Seco`;

    return this.sendMail({ to: user.email, subject, html, text });
  }

  // 6. Send New Application Received Email to Host by Event ID
  async sendNewApplicationReceivedEmailById(eventId: string): Promise<boolean> {
    const event = await this.getEventById(eventId);

    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    // Get the host/creator of the event
    const host = await this.getUserById(event.created_by);
    if (!host) {
      throw new Error(`Host with ID ${event.created_by} not found`);
    }

    const viewApplicationLink = `${process.env.VITE_FRONTEND_BASE_URL}/event/manage/${eventId}`;

    const subject = `New application received for ${event.title}`;
    const viewButton = viewApplicationLink
      ? `<a href="${viewApplicationLink}" style="background-color: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Application</a>`
      : "";

    const html = `
      <p>Hi ${host.firstName},</p>
      <p>A new application has been submitted for ${
        event.title
      }. Log in to review the details.</p>
      ${viewButton ? `<p>👉 ${viewButton}</p>` : ""}
      <p>— Team Seco</p>
    `;
    const text = `Hi ${
      host.firstName
    },\n\nA new application has been submitted for ${
      event.title
    }. Log in to review the details.\n\n${
      viewApplicationLink ? `👉 View Application: ${viewApplicationLink}\n` : ""
    }\n— Team Seco`;

    return this.sendMail({ to: host.email, subject, html, text });
  }

  // 7. Send Judge Response Notification Email by Judge ID and Event ID
  async sendJudgeResponseNotificationEmailById(
    judgeId: string,
    eventId: string,
    response: "accepted" | "declined",
    viewJudgeStatusLink?: string
  ): Promise<boolean> {
    const judge = await this.getJudgeById(judgeId);
    const event = await this.getEventById(eventId);

    if (!judge) {
      throw new Error(`Judge with ID ${judgeId} not found`);
    }
    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    // Get the host/creator of the event
    const host = await this.getUserById(event.created_by);
    if (!host) {
      throw new Error(`Host with ID ${event.created_by} not found`);
    }

    const subject = `Judge response for ${event.title}`;
    const viewButton = viewJudgeStatusLink
      ? `<a href="${viewJudgeStatusLink}" style="background-color: #17a2b8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Judge Status</a>`
      : "";

    const html = `
      <p>Hi ${host.firstName},</p>
      <p>${
        judge.firstName
      } has ${response} your invitation to join as a judge for ${
      event.title
    }.</p>
      ${viewButton ? `<p>👉 ${viewButton}</p>` : ""}
      <p>— Team Seco</p>
    `;
    const text = `Hi ${host.firstName},\n\n${
      judge.firstName
    } has ${response} your invitation to join as a judge for ${
      event.title
    }.\n\n${
      viewJudgeStatusLink
        ? `👉 View Judge Status: ${viewJudgeStatusLink}\n`
        : ""
    }\n— Team Seco`;

    return this.sendMail({ to: host.email, subject, html, text });
  }

  // 8. Send Enhanced Welcome Email by User ID
  async sendEnhancedWelcomeEmailById(userId: string): Promise<boolean> {
    const user = await this.getUserById(userId);

    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    const completeProfileLink = `${process.env.VITE_FRONTEND_BASE_URL}/profile`;

    const subject = "Welcome to Seco 🚀";
    const completeProfileButton = completeProfileLink
      ? `<a href="${completeProfileLink}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Complete Profile</a>`
      : "";

    const html = `
      <p>Hi ${user.firstName},</p>
      <p>Welcome aboard! You're now part of Seco — where founders, hosts, and programs connect.</p>
      <p>Get started by completing your profile and exploring opportunities.</p>
      ${completeProfileButton ? `<p>👉 ${completeProfileButton}</p>` : ""}
      <p>— Team Seco</p>
    `;
    const text = `Hi ${
      user.firstName
    },\n\nWelcome aboard! You're now part of Seco — where founders, hosts, and programs connect.\n\nGet started by completing your profile and exploring opportunities.\n\n${
      completeProfileLink ? `👉 Complete Profile: ${completeProfileLink}\n` : ""
    }\n— Team Seco`;

    return this.sendMail({ to: user.email, subject, html, text });
  }

  // 9. Send Password Change Alert Email by User ID
  async sendPasswordChangeAlertEmailById(
    userId: string,
    resetPasswordLink?: string
  ): Promise<boolean> {
    const user = await this.getUserById(userId);

    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }

    const subject = "Your password has been updated";
    const resetPasswordButton = resetPasswordLink
      ? `<a href="${resetPasswordLink}" style="background-color: #dc3545; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a>`
      : "";

    const html = `
      <p>Hi ${user.firstName},</p>
      <p>We wanted to let you know that your Seco password was recently changed.</p>
      <p>If this was you, no further action is required. If you didn't make this change, please reset your password immediately.</p>
      ${resetPasswordButton ? `<p>👉 ${resetPasswordButton}</p>` : ""}
      <p>— Team Seco</p>
    `;
    const text = `Hi ${
      user.firstName
    },\n\nWe wanted to let you know that your Seco password was recently changed.\n\nIf this was you, no further action is required. If you didn't make this change, please reset your password immediately.\n\n${
      resetPasswordLink ? `👉 Reset Password: ${resetPasswordLink}\n` : ""
    }\n— Team Seco`;

    return this.sendMail({ to: user.email, subject, html, text });
  }

  // Bulk email functions using IDs

  // Send emails to multiple users by their IDs
  async sendBulkEmailByUserIds(
    userIds: string[],
    emailType: string,
    additionalData?: any
  ): Promise<{ success: number; failed: number; errors: string[] }> {
    let successCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (const userId of userIds) {
      try {
        switch (emailType) {
          case "welcome":
            await this.sendEnhancedWelcomeEmailById(userId);
            break;
          case "event-reminder":
            await this.sendEventReminderEmailById(
              userId,
              additionalData?.eventId
            );
            break;
          case "rsvp-reminder":
            await this.sendRSVPReminderEmailById(
              userId,
              additionalData?.eventId,
              additionalData?.rsvpLink
            );
            break;
          case "registration-confirmed":
            await this.sendRegistrationConfirmedEmailById(
              userId,
              additionalData?.eventId
            );
            break;
          default:
            throw new Error(`Unsupported email type: ${emailType}`);
        }
        successCount++;
      } catch (error: any) {
        failedCount++;
        errors.push(`User ${userId}: ${error.message}`);
      }
    }

    return { success: successCount, failed: failedCount, errors };
  }
}

export default new MailService();
