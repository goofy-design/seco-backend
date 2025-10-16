import { Request, Response } from "express";
import mailService from "@/service/mailService";
import { supabase } from "@/config/supabase";

interface BulkEmailItem {
  name: string;
  mail: string;
  subject: string;
  body: string;
}

class MailController {
  async sendMail(req: Request, res: Response) {
    try {
      const { to, subject, text, html, cc, bcc } = req.body;

      if (!to || !subject) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "Both 'to' and 'subject' are required",
        });
      }

      if (!text && !html) {
        return res.status(400).json({
          error: "Missing email content",
          details: "Either 'text' or 'html' content is required",
        });
      }

      await mailService.sendMail({
        to,
        subject,
        text,
        html,
        cc,
        bcc,
      });

      return res.status(200).json({
        success: true,
        message: "Email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending email:", error);
      return res.status(500).json({
        error: "Failed to send email",
        details: error.message,
      });
    }
  }

  async sendBulkEmails(req: Request, res: Response) {
    try {
      const emails: BulkEmailItem[] = req.body;

      if (!Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({
          error: "Invalid request body",
          details: "Request body must be an array of email objects",
        });
      }

      const results = [];
      let successCount = 0;
      let failureCount = 0;

      for (const emailItem of emails) {
        const { name, mail, subject, body } = emailItem;

        if (!name || !mail || !subject || !body) {
          results.push({
            recipient: mail || "unknown",
            success: false,
            error: "Missing required fields (name, mail, subject, body)",
          });
          failureCount++;
          continue;
        }

        try {
          await mailService.sendMail({
            to: mail,
            subject,
            html: `<p>Hello ${name},</p><div>${body}</div>`,
            text: `Hello ${name},\n\n${body}`,
          });

          results.push({
            recipient: mail,
            success: true,
            message: "Email sent successfully",
          });
          successCount++;
        } catch (error: any) {
          results.push({
            recipient: mail,
            success: false,
            error: error.message || "Unknown error occurred",
          });
          failureCount++;
        }
      }

      return res.status(200).json({
        success: true,
        message: `Bulk email process completed. ${successCount} sent, ${failureCount} failed.`,
        summary: {
          total: emails.length,
          successful: successCount,
          failed: failureCount,
        },
        results,
      });
    } catch (error: any) {
      console.error("Error sending bulk emails:", error);
      return res.status(500).json({
        error: "Failed to send bulk emails",
        details: error.message,
      });
    }
  }

  async sendWelcomeEmail(req: Request, res: Response) {
    try {
      const { to, name } = req.body;

      if (!to || !name) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "Both 'to' and 'name' are required",
        });
      }

      await mailService.sendWelcomeEmail(to, name);

      return res.status(200).json({
        success: true,
        message: "Welcome email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending welcome email:", error);
      return res.status(500).json({
        error: "Failed to send welcome email",
        details: error.message,
      });
    }
  }

  async sendBulkWelcomeEmails(req: Request, res: Response) {
    try {
      const emails: BulkEmailItem[] = req.body;

      if (!Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({
          error: "Invalid request body",
          details: "Request body must be an array of email objects",
        });
      }

      const results = [];
      let successCount = 0;
      let failureCount = 0;

      for (const emailItem of emails) {
        const { name, mail } = emailItem;

        if (!name || !mail) {
          results.push({
            recipient: mail || "unknown",
            success: false,
            error: "Missing required fields (name, mail)",
          });
          failureCount++;
          continue;
        }

        try {
          await mailService.sendWelcomeEmail(mail, name);

          results.push({
            recipient: mail,
            success: true,
            message: "Welcome email sent successfully",
          });
          successCount++;
        } catch (error: any) {
          results.push({
            recipient: mail,
            success: false,
            error: error.message || "Unknown error occurred",
          });
          failureCount++;
        }
      }

      return res.status(200).json({
        success: true,
        message: `Bulk welcome email process completed. ${successCount} sent, ${failureCount} failed.`,
        summary: {
          total: emails.length,
          successful: successCount,
          failed: failureCount,
        },
        results,
      });
    } catch (error: any) {
      console.error("Error sending bulk welcome emails:", error);
      return res.status(500).json({
        error: "Failed to send bulk welcome emails",
        details: error.message,
      });
    }
  }

  async sendPasswordResetEmail(req: Request, res: Response) {
    try {
      const { to, resetToken } = req.body;

      if (!to || !resetToken) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "Both 'to' and 'resetToken' are required",
        });
      }

      await mailService.sendPasswordResetEmail(to, resetToken);

      return res.status(200).json({
        success: true,
        message: "Password reset email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending password reset email:", error);
      return res.status(500).json({
        error: "Failed to send password reset email",
        details: error.message,
      });
    }
  }

  async sendNotificationEmail(req: Request, res: Response) {
    try {
      const { to, title, message } = req.body;

      if (!to || !title || !message) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'to', 'title', and 'message' are required",
        });
      }

      await mailService.sendNotificationEmail(to, title, message);

      return res.status(200).json({
        success: true,
        message: "Notification email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending notification email:", error);
      return res.status(500).json({
        error: "Failed to send notification email",
        details: error.message,
      });
    }
  }

  async sendBulkNotificationEmails(req: Request, res: Response) {
    try {
      const emails: BulkEmailItem[] = req.body;

      if (!Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({
          error: "Invalid request body",
          details: "Request body must be an array of email objects",
        });
      }

      const results = [];
      let successCount = 0;
      let failureCount = 0;

      for (const emailItem of emails) {
        const { name, mail, subject, body } = emailItem;

        if (!name || !mail || !subject || !body) {
          results.push({
            recipient: mail || "unknown",
            success: false,
            error: "Missing required fields (name, mail, subject, body)",
          });
          failureCount++;
          continue;
        }

        try {
          await mailService.sendNotificationEmail(mail, subject, body);

          results.push({
            recipient: mail,
            success: true,
            message: "Notification email sent successfully",
          });
          successCount++;
        } catch (error: any) {
          results.push({
            recipient: mail,
            success: false,
            error: error.message || "Unknown error occurred",
          });
          failureCount++;
        }
      }

      return res.status(200).json({
        success: true,
        message: `Bulk notification email process completed. ${successCount} sent, ${failureCount} failed.`,
        summary: {
          total: emails.length,
          successful: successCount,
          failed: failureCount,
        },
        results,
      });
    } catch (error: any) {
      console.error("Error sending bulk notification emails:", error);
      return res.status(500).json({
        error: "Failed to send bulk notification emails",
        details: error.message,
      });
    }
  }

  async sendMailToJudge(req: Request, res: Response) {
    try {
      const { id } = req.params; // event_id

      const { data: event, error: eventError } = await supabase
        .from("events")
        .select("*")
        .eq("id", id)
        .single();
      if (eventError || !event) {
        console.error("Error fetching event:", eventError);
        return res.status(404).json({
          error: "Event not found",
          details: eventError?.message || "No event found with the given ID",
        });
      }
      const { data: applications, error: appError } = await supabase
        .from("event_applications")
        .select("judge_id")
        .eq("event_id", id);
      // Get unique judge_ids
      const uniqueJudgeIds = [
        ...new Set(applications?.map((app) => app.judge_id).filter(Boolean)),
      ];
      const { data: users, error: userError } = await supabase
        .from("judge")
        .select("*")
        .in("id", uniqueJudgeIds);

      if (appError) {
        console.error("Error fetching applications:", appError);
        return res.status(500).json({
          error: "Failed to fetch applications",
          details: appError.message,
        });
      }
      if (users && users.length > 0) {
        for (const user of users) {
          const judgeId = user.id;
          const judgeLink = `${process.env.VITE_FRONTEND_BASE_URL}/judge/${event.id}/${judgeId}`;

          await mailService.sendMail({
            to: user.email,
            subject: `New Evaluation Assignment - ${event.title}`,
            text: `Dear ${user.name},

    You have been assigned participants to evaluate for the ${event.title} event. Please use the following link to access your evaluation panel:

    ${judgeLink}

    Your assigned participants and evaluation criteria are available in the panel.

    Thank you for your participation!
    `,
            html: `<p>Dear ${user.name},</p>
    <p>You have been assigned participants to evaluate for the ${event.title} event. Please use the following link to access your evaluation panel:</p>
    <p><a href="${judgeLink}">${judgeLink}</a></p>
    <p>Your assigned participants and evaluation criteria are available in the panel.</p>
    <p>Thank you for your participation!</p>`,
          });
        }
      }

      return res.status(200).json({
        success: true,
        message: "Emails sent to all judges successfully",
      });
    } catch (error: any) {
      console.error("Error in sendMailToJudge:", error);
      return res.status(500).json({
        error: "Failed to fetch event and user data",
        details: error.message,
      });
    }
  }

  async sendUpdateEmail(req: Request, res: Response) {
    try {
      const { id } = req.params; // event_id
      const { sendTo, priority, subject, message } = req.body;

      // Validate required fields
      if (!id) {
        return res.status(400).json({
          error: "Missing required parameter",
          details: "Event ID is required in the URL",
        });
      }

      if (!sendTo || !priority || !subject || !message) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "sendTo, priority, subject, and message are required",
        });
      }

      // Check if event exists
      const { data: event, error: eventError } = await supabase
        .from("events")
        .select("*")
        .eq("id", id)
        .single();

      if (eventError || !event) {
        return res.status(404).json({
          error: "Event not found",
          details: eventError?.message || "No event found with the given ID",
        });
      }

      // Prepare subject with priority prefix
      let finalSubject = subject;
      if (priority === "High Priority") {
        finalSubject = `High Priority: ${subject}`;
      } else if (priority === "Urgent") {
        finalSubject = `URGENT: ${subject}`;
      }

      const recipients = [];
      const results = [];
      let successCount = 0;
      let failureCount = 0;

      // Fetch judges if needed
      if (sendTo === "All Recipients" || sendTo === "Judges Only") {
        const { data: applications, error: appError } = await supabase
          .from("event_applications")
          .select("judge_id")
          .eq("event_id", id);

        if (appError) {
          return res.status(500).json({
            error: "Failed to fetch judge applications",
            details: appError.message,
          });
        }

        // Get unique judge_ids
        const uniqueJudgeIds = [
          ...new Set(applications?.map((app) => app.judge_id).filter(Boolean)),
        ];

        if (uniqueJudgeIds.length > 0) {
          const { data: judges, error: judgeError } = await supabase
            .from("judge")
            .select("id, name, email")
            .in("id", uniqueJudgeIds);

          if (judgeError) {
            return res.status(500).json({
              error: "Failed to fetch judges",
              details: judgeError.message,
            });
          }

          recipients.push(
            ...(judges || []).map((judge) => ({ ...judge, type: "judge" }))
          );
        }
      }

      // Fetch participants if needed
      if (sendTo === "All Recipients" || sendTo === "Participants Only") {
        const { data: applications, error: appError } = await supabase
          .from("event_applications")
          .select("user_id")
          .eq("event_id", id);

        if (appError) {
          return res.status(500).json({
            error: "Failed to fetch participant applications",
            details: appError.message,
          });
        }

        // Get unique user_ids
        const uniqueUserIds = [
          ...new Set(applications?.map((app) => app.user_id).filter(Boolean)),
        ];

        if (uniqueUserIds.length > 0) {
          const { data: participants, error: participantError } = await supabase
            .from("users")
            .select("id, name, email")
            .in("id", uniqueUserIds);

          if (participantError) {
            return res.status(500).json({
              error: "Failed to fetch participants",
              details: participantError.message,
            });
          }

          recipients.push(
            ...(participants || []).map((participant) => ({
              ...participant,
              type: "participant",
            }))
          );
        }
      }

      if (recipients.length === 0) {
        return res.status(404).json({
          error: "No recipients found",
          details: "No judges or participants found for this event",
        });
      }

      // Send emails to all recipients
      for (const recipient of recipients) {
        try {
          await mailService.sendMail({
            to: recipient.email,
            subject: finalSubject,
            html: `<p>Dear ${
              recipient.name || "Recipient"
            },</p><div>${message}</div><p>Best regards,<br>The SECO Team</p>`,
            text: `Dear ${
              recipient.name || "Recipient"
            },\n\n${message}\n\nBest regards,\nThe SECO Team`,
          });

          results.push({
            recipient: recipient.email,
            name: recipient.name,
            type: recipient.type,
            success: true,
            message: "Email sent successfully",
          });
          successCount++;
        } catch (error: any) {
          results.push({
            recipient: recipient.email,
            name: recipient.name,
            type: recipient.type,
            success: false,
            error: error.message || "Unknown error occurred",
          });
          failureCount++;
        }
      }

      return res.status(200).json({
        success: true,
        message: `Update email process completed. ${successCount} sent, ${failureCount} failed.`,
        event: {
          id: event.id,
          title: event.title,
        },
        sendTo,
        priority,
        subject: finalSubject,
        summary: {
          total: recipients.length,
          successful: successCount,
          failed: failureCount,
        },
        results,
      });
    } catch (error: any) {
      console.error("Error sending update email:", error);
      return res.status(500).json({
        error: "Failed to send update email",
        details: error.message,
      });
    }
  }

  // Test SMTP connection with database configuration
  async testConnection(req: Request, res: Response) {
    try {
      const status = await mailService.getConnectionStatus();

      return res.status(200).json({
        success: true,
        message: "SMTP connection status retrieved",
        data: status,
      });
    } catch (error: any) {
      console.error("Error testing SMTP connection:", error);
      return res.status(500).json({
        error: "Failed to test SMTP connection",
        details: error.message,
      });
    }
  }

  // Test SMTP connection with custom configuration
  async testCustomConnection(req: Request, res: Response) {
    try {
      const { smtpHost, smtpPort, smtpUsername, smtpPassword } = req.body;

      if (!smtpHost || !smtpPort || !smtpUsername || !smtpPassword) {
        return res.status(400).json({
          error: "Missing required fields",
          details:
            "All SMTP configuration fields are required: smtpHost, smtpPort, smtpUsername, smtpPassword",
        });
      }

      const result = await mailService.testCustomSMTPConnection({
        smtpHost,
        smtpPort: smtpPort.toString(),
        smtpUsername,
        smtpPassword,
      });

      if (result.success) {
        return res.status(200).json({
          success: true,
          message: "SMTP configuration test successful",
          data: {
            messageId: result.messageId,
            host: smtpHost,
            port: smtpPort,
            username: smtpUsername,
          },
        });
      } else {
        return res.status(400).json({
          success: false,
          message: "SMTP configuration test failed",
          error: result.error,
        });
      }
    } catch (error: any) {
      console.error("Error testing custom SMTP connection:", error);
      return res.status(500).json({
        error: "Failed to test custom SMTP connection",
        details: error.message,
      });
    }
  }

  // Send a test email using current database configuration
  async sendTestEmail(req: Request, res: Response) {
    try {
      const { to, testMessage } = req.body;

      if (!to) {
        return res.status(400).json({
          error: "Missing required field",
          details: "'to' email address is required",
        });
      }

      const subject = "SECO SMTP Configuration Test";
      const message =
        testMessage ||
        "This is a test email to verify SMTP configuration is working correctly.";

      const html = `
        <h2>SMTP Configuration Test</h2>
        <p>${message}</p>
        <p><em>Sent at: ${new Date().toISOString()}</em></p>
        <p>Best regards,<br>SECO System</p>
      `;

      await mailService.sendMail({
        to,
        subject,
        html,
        text: `${subject}\n\n${message}\n\nSent at: ${new Date().toISOString()}\n\nBest regards,\nSECO System`,
      });

      return res.status(200).json({
        success: true,
        message: "Test email sent successfully",
        data: {
          to,
          subject,
          sentAt: new Date().toISOString(),
        },
      });
    } catch (error: any) {
      console.error("Error sending test email:", error);
      return res.status(500).json({
        error: "Failed to send test email",
        details: error.message,
      });
    }
  }

  // Reinitialize mail service with fresh database configuration
  async reinitializeService(req: Request, res: Response) {
    try {
      await mailService.reinitialize();
      const status = await mailService.getConnectionStatus();

      return res.status(200).json({
        success: true,
        message: "Mail service reinitialized successfully",
        data: status,
      });
    } catch (error: any) {
      console.error("Error reinitializing mail service:", error);
      return res.status(500).json({
        error: "Failed to reinitialize mail service",
        details: error.message,
      });
    }
  }

  // 1. Application Submitted Successfully
  async sendApplicationSubmittedEmail(req: Request, res: Response) {
    try {
      const { to, firstName, programName } = req.body;

      if (!to || !firstName || !programName) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'to', 'firstName', and 'programName' are required",
        });
      }

      const subject = "Your application has been submitted successfully";
      const html = `
        <p>Hi ${firstName},</p>
        <p>Thank you for applying to ${programName}. Your application has been received and is now under review. We'll notify you once there are updates.</p>
        <p>— Team Seco</p>
      `;
      const text = `Hi ${firstName},\n\nThank you for applying to ${programName}. Your application has been received and is now under review. We'll notify you once there are updates.\n\n— Team Seco`;

      await mailService.sendMail({
        to,
        subject,
        html,
        text,
      });

      return res.status(200).json({
        success: true,
        message: "Application submitted email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending application submitted email:", error);
      return res.status(500).json({
        error: "Failed to send application submitted email",
        details: error.message,
      });
    }
  }

  // 2. Registration Confirmed
  async sendRegistrationConfirmedEmail(req: Request, res: Response) {
    try {
      const { to, firstName, eventName, date, venue } = req.body;

      if (!to || !firstName || !eventName) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'to', 'firstName', and 'eventName' are required",
        });
      }

      const subject = `You're registered for ${eventName} 🎉`;
      const html = `
        <p>Hi ${firstName},</p>
        <p>Your registration for ${eventName} is confirmed. We look forward to having you with us${
        date ? ` on ${date}` : ""
      }${venue ? ` at ${venue}` : ""}.</p>
        <p>Save the date and see you soon!</p>
        <p>— Team Seco</p>
      `;
      const text = `Hi ${firstName},\n\nYour registration for ${eventName} is confirmed. We look forward to having you with us${
        date ? ` on ${date}` : ""
      }${
        venue ? ` at ${venue}` : ""
      }.\n\nSave the date and see you soon!\n\n— Team Seco`;

      await mailService.sendMail({
        to,
        subject,
        html,
        text,
      });

      return res.status(200).json({
        success: true,
        message: "Registration confirmed email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending registration confirmed email:", error);
      return res.status(500).json({
        error: "Failed to send registration confirmed email",
        details: error.message,
      });
    }
  }

  // 3. Event Details Updated
  async sendEventDetailsUpdatedEmail(req: Request, res: Response) {
    try {
      const { to, firstName, eventName, newDate, newTime, newVenue } = req.body;

      if (!to || !firstName || !eventName) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'to', 'firstName', and 'eventName' are required",
        });
      }

      const subject = `Update: ${eventName} schedule change`;
      const html = `
        <p>Hi ${firstName},</p>
        <p>Please note that the details for ${eventName} have been updated:</p>
        <ul>
          ${newDate ? `<li><strong>Date:</strong> ${newDate}</li>` : ""}
          ${newTime ? `<li><strong>Time:</strong> ${newTime}</li>` : ""}
          ${newVenue ? `<li><strong>Venue/Link:</strong> ${newVenue}</li>` : ""}
        </ul>
        <p>Thanks for staying flexible, and we can't wait to see you there.</p>
        <p>— Team Seco</p>
      `;
      const text = `Hi ${firstName},\n\nPlease note that the details for ${eventName} have been updated:\n\n${
        newDate ? `Date: ${newDate}\n` : ""
      }${newTime ? `Time: ${newTime}\n` : ""}${
        newVenue ? `Venue/Link: ${newVenue}\n` : ""
      }\nThanks for staying flexible, and we can't wait to see you there.\n\n— Team Seco`;

      await mailService.sendMail({
        to,
        subject,
        html,
        text,
      });

      return res.status(200).json({
        success: true,
        message: "Event details updated email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending event details updated email:", error);
      return res.status(500).json({
        error: "Failed to send event details updated email",
        details: error.message,
      });
    }
  }

  // 4. Reminder Before Event Starts
  async sendEventReminderEmail(req: Request, res: Response) {
    try {
      const { to, firstName, eventName, date, time, venue } = req.body;

      if (!to || !firstName || !eventName) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'to', 'firstName', and 'eventName' are required",
        });
      }

      const subject = `Reminder: ${eventName} is happening tomorrow`;
      const html = `
        <p>Hi ${firstName},</p>
        <p>Just a quick reminder: ${eventName} is happening${
        date && time
          ? ` on ${date} at ${time}`
          : date
          ? ` on ${date}`
          : time
          ? ` at ${time}`
          : ""
      }${venue ? ` at ${venue}` : ""}.</p>
        <p>We're excited to have you with us!</p>
        <p>— Team Seco</p>
      `;
      const text = `Hi ${firstName},\n\nJust a quick reminder: ${eventName} is happening${
        date && time
          ? ` on ${date} at ${time}`
          : date
          ? ` on ${date}`
          : time
          ? ` at ${time}`
          : ""
      }${
        venue ? ` at ${venue}` : ""
      }.\n\nWe're excited to have you with us!\n\n— Team Seco`;

      await mailService.sendMail({
        to,
        subject,
        html,
        text,
      });

      return res.status(200).json({
        success: true,
        message: "Event reminder email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending event reminder email:", error);
      return res.status(500).json({
        error: "Failed to send event reminder email",
        details: error.message,
      });
    }
  }

  // 5. RSVP Reminder
  async sendRSVPReminderEmail(req: Request, res: Response) {
    try {
      const { to, firstName, eventName, rsvpLink } = req.body;

      if (!to || !firstName || !eventName) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'to', 'firstName', and 'eventName' are required",
        });
      }

      const subject = `Don't forget to RSVP for ${eventName}`;
      const rsvpButton = rsvpLink
        ? `<a href="${rsvpLink}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Confirm RSVP</a>`
        : "";

      const html = `
        <p>Hi ${firstName},</p>
        <p>We noticed you haven't confirmed your RSVP for ${eventName} yet. Please take a moment to confirm your attendance so we can plan accordingly.</p>
        ${rsvpButton ? `<p>👉 ${rsvpButton}</p>` : ""}
        <p>— Team Seco</p>
      `;
      const text = `Hi ${firstName},\n\nWe noticed you haven't confirmed your RSVP for ${eventName} yet. Please take a moment to confirm your attendance so we can plan accordingly.\n\n${
        rsvpLink ? `👉 Confirm RSVP: ${rsvpLink}\n` : ""
      }\n— Team Seco`;

      await mailService.sendMail({
        to,
        subject,
        html,
        text,
      });

      return res.status(200).json({
        success: true,
        message: "RSVP reminder email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending RSVP reminder email:", error);
      return res.status(500).json({
        error: "Failed to send RSVP reminder email",
        details: error.message,
      });
    }
  }

  // 6. New Applications Received (Host)
  async sendNewApplicationReceivedEmail(req: Request, res: Response) {
    try {
      const { to, hostName, programName, viewApplicationLink } = req.body;

      if (!to || !hostName || !programName) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'to', 'hostName', and 'programName' are required",
        });
      }

      const subject = `New application received for ${programName}`;
      const viewButton = viewApplicationLink
        ? `<a href="${viewApplicationLink}" style="background-color: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Application</a>`
        : "";

      const html = `
        <p>Hi ${hostName},</p>
        <p>A new application has been submitted for ${programName}. Log in to review the details.</p>
        ${viewButton ? `<p>👉 ${viewButton}</p>` : ""}
        <p>— Team Seco</p>
      `;
      const text = `Hi ${hostName},\n\nA new application has been submitted for ${programName}. Log in to review the details.\n\n${
        viewApplicationLink
          ? `👉 View Application: ${viewApplicationLink}\n`
          : ""
      }\n— Team Seco`;

      await mailService.sendMail({
        to,
        subject,
        html,
        text,
      });

      return res.status(200).json({
        success: true,
        message: "New application received email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending new application received email:", error);
      return res.status(500).json({
        error: "Failed to send new application received email",
        details: error.message,
      });
    }
  }

  // 7. Judges Invited → Accepted/Declined (Host Notification)
  async sendJudgeResponseNotificationEmail(req: Request, res: Response) {
    try {
      const {
        to,
        hostName,
        judgeName,
        programName,
        response,
        viewJudgeStatusLink,
      } = req.body;

      if (!to || !hostName || !judgeName || !programName || !response) {
        return res.status(400).json({
          error: "Missing required fields",
          details:
            "'to', 'hostName', 'judgeName', 'programName', and 'response' are required",
        });
      }

      if (!["accepted", "declined"].includes(response.toLowerCase())) {
        return res.status(400).json({
          error: "Invalid response value",
          details: "Response must be either 'accepted' or 'declined'",
        });
      }

      const subject = `Judge response for ${programName}`;
      const viewButton = viewJudgeStatusLink
        ? `<a href="${viewJudgeStatusLink}" style="background-color: #17a2b8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">View Judge Status</a>`
        : "";

      const html = `
        <p>Hi ${hostName},</p>
        <p>${judgeName} has ${response.toLowerCase()} your invitation to join as a judge for ${programName}.</p>
        ${viewButton ? `<p>👉 ${viewButton}</p>` : ""}
        <p>— Team Seco</p>
      `;
      const text = `Hi ${hostName},\n\n${judgeName} has ${response.toLowerCase()} your invitation to join as a judge for ${programName}.\n\n${
        viewJudgeStatusLink
          ? `👉 View Judge Status: ${viewJudgeStatusLink}\n`
          : ""
      }\n— Team Seco`;

      await mailService.sendMail({
        to,
        subject,
        html,
        text,
      });

      return res.status(200).json({
        success: true,
        message: "Judge response notification email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending judge response notification email:", error);
      return res.status(500).json({
        error: "Failed to send judge response notification email",
        details: error.message,
      });
    }
  }

  // 8. Welcome Message After Signup (Enhanced version of existing welcome email)
  async sendEnhancedWelcomeEmail(req: Request, res: Response) {
    try {
      const { to, firstName, completeProfileLink } = req.body;

      if (!to || !firstName) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'to' and 'firstName' are required",
        });
      }

      const subject = "Welcome to Seco 🚀";
      const completeProfileButton = completeProfileLink
        ? `<a href="${completeProfileLink}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Complete Profile</a>`
        : "";

      const html = `
        <p>Hi ${firstName},</p>
        <p>Welcome aboard! You're now part of Seco — where founders, hosts, and programs connect.</p>
        <p>Get started by completing your profile and exploring opportunities.</p>
        ${completeProfileButton ? `<p>👉 ${completeProfileButton}</p>` : ""}
        <p>— Team Seco</p>
      `;
      const text = `Hi ${firstName},\n\nWelcome aboard! You're now part of Seco — where founders, hosts, and programs connect.\n\nGet started by completing your profile and exploring opportunities.\n\n${
        completeProfileLink
          ? `👉 Complete Profile: ${completeProfileLink}\n`
          : ""
      }\n— Team Seco`;

      await mailService.sendMail({
        to,
        subject,
        html,
        text,
      });

      return res.status(200).json({
        success: true,
        message: "Enhanced welcome email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending enhanced welcome email:", error);
      return res.status(500).json({
        error: "Failed to send enhanced welcome email",
        details: error.message,
      });
    }
  }

  // 9. Password Change / Security Alert
  async sendPasswordChangeAlertEmail(req: Request, res: Response) {
    try {
      const { to, firstName, resetPasswordLink } = req.body;

      if (!to || !firstName) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'to' and 'firstName' are required",
        });
      }

      const subject = "Your password has been updated";
      const resetPasswordButton = resetPasswordLink
        ? `<a href="${resetPasswordLink}" style="background-color: #dc3545; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a>`
        : "";

      const html = `
        <p>Hi ${firstName},</p>
        <p>We wanted to let you know that your Seco password was recently changed.</p>
        <p>If this was you, no further action is required. If you didn't make this change, please reset your password immediately.</p>
        ${resetPasswordButton ? `<p>👉 ${resetPasswordButton}</p>` : ""}
        <p>— Team Seco</p>
      `;
      const text = `Hi ${firstName},\n\nWe wanted to let you know that your Seco password was recently changed.\n\nIf this was you, no further action is required. If you didn't make this change, please reset your password immediately.\n\n${
        resetPasswordLink ? `👉 Reset Password: ${resetPasswordLink}\n` : ""
      }\n— Team Seco`;

      await mailService.sendMail({
        to,
        subject,
        html,
        text,
      });

      return res.status(200).json({
        success: true,
        message: "Password change alert email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending password change alert email:", error);
      return res.status(500).json({
        error: "Failed to send password change alert email",
        details: error.message,
      });
    }
  }

  // Internal functions using IDs - these can be called by other files

  // 1. Send Application Submitted Email by User ID
  async sendApplicationSubmittedEmailById(req: Request, res: Response) {
    try {
      const { userId, programName } = req.body;

      if (!userId || !programName) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'userId' and 'programName' are required",
        });
      }

      await mailService.sendApplicationSubmittedEmailById(userId, programName);

      return res.status(200).json({
        success: true,
        message: "Application submitted email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending application submitted email by ID:", error);
      return res.status(500).json({
        error: "Failed to send application submitted email",
        details: error.message,
      });
    }
  }

  // 2. Send Registration Confirmed Email by User ID and Event ID
  async sendRegistrationConfirmedEmailById(req: Request, res: Response) {
    try {
      const { userId, eventId } = req.body;

      if (!userId || !eventId) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'userId' and 'eventId' are required",
        });
      }

      await mailService.sendRegistrationConfirmedEmailById(userId, eventId);

      return res.status(200).json({
        success: true,
        message: "Registration confirmed email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending registration confirmed email by ID:", error);
      return res.status(500).json({
        error: "Failed to send registration confirmed email",
        details: error.message,
      });
    }
  }

  // 3. Send Event Details Updated Email by User ID and Event ID
  async sendEventDetailsUpdatedEmailById(req: Request, res: Response) {
    try {
      const { userId, eventId, updates } = req.body;

      if (!userId || !eventId || !updates) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'userId', 'eventId', and 'updates' are required",
        });
      }

      await mailService.sendEventDetailsUpdatedEmailById(eventId);

      return res.status(200).json({
        success: true,
        message: "Event details updated email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending event details updated email by ID:", error);
      return res.status(500).json({
        error: "Failed to send event details updated email",
        details: error.message,
      });
    }
  }

  // 4. Send Event Reminder Email by User ID and Event ID
  async sendEventReminderEmailById(req: Request, res: Response) {
    try {
      const { userId, eventId } = req.body;

      if (!userId || !eventId) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'userId' and 'eventId' are required",
        });
      }

      await mailService.sendEventReminderEmailById(userId, eventId);

      return res.status(200).json({
        success: true,
        message: "Event reminder email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending event reminder email by ID:", error);
      return res.status(500).json({
        error: "Failed to send event reminder email",
        details: error.message,
      });
    }
  }

  // 5. Send RSVP Reminder Email by User ID and Event ID
  async sendRSVPReminderEmailById(req: Request, res: Response) {
    try {
      const { userId, eventId, rsvpLink } = req.body;

      if (!userId || !eventId) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'userId' and 'eventId' are required",
        });
      }

      await mailService.sendRSVPReminderEmailById(userId, eventId, rsvpLink);

      return res.status(200).json({
        success: true,
        message: "RSVP reminder email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending RSVP reminder email by ID:", error);
      return res.status(500).json({
        error: "Failed to send RSVP reminder email",
        details: error.message,
      });
    }
  }

  // 6. Send New Application Received Email by Event ID
  async sendNewApplicationReceivedEmailById(req: Request, res: Response) {
    try {
      const { eventId, viewApplicationLink } = req.body;

      if (!eventId) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'eventId' is required",
        });
      }

      await mailService.sendNewApplicationReceivedEmailById(eventId);

      return res.status(200).json({
        success: true,
        message: "New application received email sent successfully",
      });
    } catch (error: any) {
      console.error(
        "Error sending new application received email by ID:",
        error
      );
      return res.status(500).json({
        error: "Failed to send new application received email",
        details: error.message,
      });
    }
  }

  // 7. Send Judge Response Notification Email by Judge ID and Event ID
  async sendJudgeResponseNotificationEmailById(req: Request, res: Response) {
    try {
      const { judgeId, eventId, response, viewJudgeStatusLink } = req.body;

      if (!judgeId || !eventId || !response) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'judgeId', 'eventId', and 'response' are required",
        });
      }

      if (!["accepted", "declined"].includes(response.toLowerCase())) {
        return res.status(400).json({
          error: "Invalid response value",
          details: "Response must be either 'accepted' or 'declined'",
        });
      }

      await mailService.sendJudgeResponseNotificationEmailById(
        judgeId,
        eventId,
        response.toLowerCase(),
        viewJudgeStatusLink
      );

      return res.status(200).json({
        success: true,
        message: "Judge response notification email sent successfully",
      });
    } catch (error: any) {
      console.error(
        "Error sending judge response notification email by ID:",
        error
      );
      return res.status(500).json({
        error: "Failed to send judge response notification email",
        details: error.message,
      });
    }
  }

  // 8. Send Enhanced Welcome Email by User ID
  async sendEnhancedWelcomeEmailById(req: Request, res: Response) {
    try {
      const { userId, completeProfileLink } = req.body;

      if (!userId) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'userId' is required",
        });
      }

      await mailService.sendEnhancedWelcomeEmailById(userId);

      return res.status(200).json({
        success: true,
        message: "Enhanced welcome email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending enhanced welcome email by ID:", error);
      return res.status(500).json({
        error: "Failed to send enhanced welcome email",
        details: error.message,
      });
    }
  }

  // 9. Send Password Change Alert Email by User ID
  async sendPasswordChangeAlertEmailById(req: Request, res: Response) {
    try {
      const { userId, resetPasswordLink } = req.body;

      if (!userId) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'userId' is required",
        });
      }

      await mailService.sendPasswordChangeAlertEmailById(
        userId,
        resetPasswordLink
      );

      return res.status(200).json({
        success: true,
        message: "Password change alert email sent successfully",
      });
    } catch (error: any) {
      console.error("Error sending password change alert email by ID:", error);
      return res.status(500).json({
        error: "Failed to send password change alert email",
        details: error.message,
      });
    }
  }

  // Bulk email function using IDs
  async sendBulkEmailByUserIds(req: Request, res: Response) {
    try {
      const { userIds, emailType, additionalData } = req.body;

      if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'userIds' must be a non-empty array",
        });
      }

      if (!emailType) {
        return res.status(400).json({
          error: "Missing required fields",
          details: "'emailType' is required",
        });
      }

      const result = await mailService.sendBulkEmailByUserIds(
        userIds,
        emailType,
        additionalData
      );

      return res.status(200).json({
        success: true,
        message: `Bulk email process completed. ${result.success} sent, ${result.failed} failed.`,
        summary: {
          total: userIds.length,
          successful: result.success,
          failed: result.failed,
        },
        errors: result.errors,
      });
    } catch (error: any) {
      console.error("Error sending bulk emails by user IDs:", error);
      return res.status(500).json({
        error: "Failed to send bulk emails by user IDs",
        details: error.message,
      });
    }
  }
}

export default new MailController();
