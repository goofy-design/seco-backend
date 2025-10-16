import express from "express";
import { auth } from "@/middleware/auth";
import mailController from "@/controllers/mailController";

const router = express.Router();

router.post("/send", auth, mailController.sendMail);
router.post("/bulk-send", auth, mailController.sendBulkEmails);
router.post("/welcome", auth, mailController.sendWelcomeEmail);
router.post("/bulk-welcome", auth, mailController.sendBulkWelcomeEmails);
router.post("/password-reset", mailController.sendPasswordResetEmail);
router.post("/notification", auth, mailController.sendNotificationEmail);
router.post(
  "/bulk-notification",
  auth,
  mailController.sendBulkNotificationEmails
);
router.get("/send-mail-to-judge/:id", auth, mailController.sendMailToJudge);
router.post("/send-update-email/:id", auth, mailController.sendUpdateEmail);

// New email template endpoints
router.post(
  "/application-submitted",
  auth,
  mailController.sendApplicationSubmittedEmail
);
router.post(
  "/registration-confirmed",
  auth,
  mailController.sendRegistrationConfirmedEmail
);
router.post(
  "/event-details-updated",
  auth,
  mailController.sendEventDetailsUpdatedEmail
);
router.post("/event-reminder", auth, mailController.sendEventReminderEmail);
router.post("/rsvp-reminder", auth, mailController.sendRSVPReminderEmail);
router.post(
  "/new-application-received",
  auth,
  mailController.sendNewApplicationReceivedEmail
);
router.post(
  "/judge-response-notification",
  auth,
  mailController.sendJudgeResponseNotificationEmail
);
router.post("/enhanced-welcome", auth, mailController.sendEnhancedWelcomeEmail);
router.post(
  "/password-change-alert",
  auth,
  mailController.sendPasswordChangeAlertEmail
);

// ID-based email endpoints - for internal use with user/event IDs
router.post(
  "/id/application-submitted",
  auth,
  mailController.sendApplicationSubmittedEmailById
);
router.post(
  "/id/registration-confirmed",
  auth,
  mailController.sendRegistrationConfirmedEmailById
);
router.post(
  "/id/event-details-updated",
  auth,
  mailController.sendEventDetailsUpdatedEmailById
);
router.post(
  "/id/event-reminder",
  auth,
  mailController.sendEventReminderEmailById
);
router.post(
  "/id/rsvp-reminder",
  auth,
  mailController.sendRSVPReminderEmailById
);
router.post(
  "/id/new-application-received",
  auth,
  mailController.sendNewApplicationReceivedEmailById
);
router.post(
  "/id/judge-response-notification",
  auth,
  mailController.sendJudgeResponseNotificationEmailById
);
router.post(
  "/id/enhanced-welcome",
  auth,
  mailController.sendEnhancedWelcomeEmailById
);
router.post(
  "/id/password-change-alert",
  auth,
  mailController.sendPasswordChangeAlertEmailById
);
router.post("/id/bulk-email", auth, mailController.sendBulkEmailByUserIds);

// SMTP Testing endpoints
router.get("/test-connection", auth, mailController.testConnection);
router.post(
  "/test-custom-connection",
  auth,
  mailController.testCustomConnection
);
router.post("/send-test-email", auth, mailController.sendTestEmail);
router.post("/reinitialize", auth, mailController.reinitializeService);

export default router;
